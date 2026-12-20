import hashlib
import logging
import re

from django.db import transaction
from django.db.models import Max
from rest_framework import serializers

from apps.academics.models import AcademicYear, Branch, Semester, Subject, Unit
from apps.common.files import humanize_size, pdf_page_count, sha256_of, validate_pdf_upload
from apps.academics.views import assigned_subject_ids
from .models import NotePDF, UploadHistory

logger = logging.getLogger("apps")


class NoteSerializer(serializers.ModelSerializer):
    file_size_display = serializers.SerializerMethodField()
    unit_number = serializers.IntegerField(source="unit.number", read_only=True)
    unit_title = serializers.CharField(source="unit.title", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_code = serializers.CharField(source="subject.code", read_only=True)
    branch_code = serializers.CharField(source="branch.code", read_only=True)
    year_number = serializers.IntegerField(source="academic_year.number", read_only=True)
    semester_number = serializers.IntegerField(source="semester.number", read_only=True)
    overall_semester = serializers.IntegerField(source="semester.overall_number", read_only=True)
    uploaded_by_name = serializers.CharField(source="uploaded_by.full_name", read_only=True, default=None)
    is_bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = NotePDF
        fields = [
            "id", "title", "description", "keywords", "original_filename", "file_size", "file_size_display",
            "page_count", "unit", "unit_number", "unit_title", "subject", "subject_name", "subject_code",
            "branch", "branch_code", "academic_year", "year_number", "semester", "semester_number",
            "overall_semester", "is_published", "view_count", "download_count", "uploaded_by_name",
            "created_at", "updated_at", "is_bookmarked",
        ]

    def get_file_size_display(self, obj):
        return humanize_size(obj.file_size)

    def get_is_bookmarked(self, obj):
        return obj.id in self.context.get("bookmarked_ids", ())


def log_history(note, action, user, title=None, filename=None):
    UploadHistory.objects.create(
        note=note if action != UploadHistory.Action.DELETED else None,
        note_title=title or note.title,
        context=f"{note.branch.code} · {note.subject.code} · Unit {note.unit.number}",
        filename=filename or note.original_filename,
        action=action,
        user=user,
    )


class NoteWriteSerializer(serializers.ModelSerializer):
    file = serializers.FileField(required=False)
    unit = serializers.PrimaryKeyRelatedField(queryset=Unit.objects.all(), required=False)
    branch = serializers.PrimaryKeyRelatedField(
        queryset=Branch.objects.filter(is_active=True), required=False, write_only=True,
    )
    academic_year = serializers.PrimaryKeyRelatedField(
        queryset=AcademicYear.objects.filter(is_active=True), required=False, write_only=True,
    )
    semester = serializers.PrimaryKeyRelatedField(
        queryset=Semester.objects.filter(is_active=True, year__is_active=True), required=False, write_only=True,
    )
    subject_name = serializers.CharField(max_length=200, required=False, write_only=True)
    unit_title = serializers.CharField(max_length=200, required=False, write_only=True)
    # explicit default: multipart forms omit unchecked booleans, which DRF would read as False
    is_published = serializers.BooleanField(required=False, default=True)

    class Meta:
        model = NotePDF
        fields = [
            "id", "title", "description", "keywords", "unit", "branch", "academic_year", "semester",
            "subject_name", "unit_title", "is_published", "file",
        ]
        validators = []  # uniqueness handled below for clearer messages

    def validate_file(self, value):
        return validate_pdf_upload(value)

    def validate_title(self, value):
        return value.strip()

    def validate(self, attrs):
        unit = attrs.get("unit") or getattr(self.instance, "unit", None)
        title = attrs.get("title") or getattr(self.instance, "title", None)
        request = self.context.get("request")
        if request and not self.instance and request.user.role != "admin":
            if unit:
                if not self._can_submit_to_unit(request.user, unit):
                    raise serializers.ValidationError({"unit": "You can only submit notes for active courses in your upload scope."})
            else:
                self._validate_typed_target(attrs, request.user)
            attrs["is_published"] = False
        elif not self.instance and not unit:
            raise serializers.ValidationError({"unit": "Please select a unit."})
        if (
            request
            and request.user.role == "admin"
            and attrs.get("is_published", getattr(self.instance, "is_published", False))
            and unit
            and not (
                unit.is_active
                and unit.subject.is_active
                and unit.subject.branch.is_active
                and unit.subject.semester.is_active
                and unit.subject.semester.year.is_active
            )
        ):
            raise serializers.ValidationError({"is_published": "Activate the selected course and unit before publishing."})
        dup = NotePDF.objects.filter(unit=unit, title__iexact=title)
        if self.instance:
            dup = dup.exclude(pk=self.instance.pk)
        if dup.exists():
            raise serializers.ValidationError({"title": "A PDF with this title already exists in this unit."})
        upload = attrs.get("file")
        if not self.instance and not upload:
            raise serializers.ValidationError({"file": "Please choose a PDF file to upload."})
        if upload:
            digest = sha256_of(upload)
            same = NotePDF.objects.filter(unit=unit, checksum=digest)
            if self.instance:
                same = same.exclude(pk=self.instance.pk)
            if same.exists():
                raise serializers.ValidationError({"file": "This exact file is already uploaded to this unit."})
            attrs["_checksum"] = digest
        return attrs

    @staticmethod
    def _can_submit_to_unit(user, unit):
        if unit is None:
            return False
        subject = unit.subject
        if not (
            unit.is_active and subject.is_active
            and subject.branch.is_active
            and subject.semester.is_active
            and subject.semester.year.is_active
        ):
            return False
        if user.role == "student":
            return True
        if user.role == "lecturer":
            return subject.pk in assigned_subject_ids(user)
        return False

    @staticmethod
    def _validate_typed_target(attrs, user):
        branch = attrs.get("branch")
        academic_year = attrs.get("academic_year")
        semester = attrs.get("semester")
        subject_name = (attrs.get("subject_name") or "").strip()
        unit_title = (attrs.get("unit_title") or "").strip()
        errors = {}
        if not branch:
            errors["branch"] = "Select a branch."
        if not academic_year:
            errors["academic_year"] = "Select an academic year."
        if not semester:
            errors["semester"] = "Select a semester."
        if not subject_name:
            errors["subject_name"] = "Enter a subject name."
        if not unit_title:
            errors["unit_title"] = "Enter a unit name."
        if errors:
            raise serializers.ValidationError(errors)
        if semester.year_id != academic_year.id:
            raise serializers.ValidationError({"semester": "The selected semester does not belong to this year."})
        attrs["subject_name"] = subject_name
        attrs["unit_title"] = unit_title
        if user.role == "lecturer":
            assigned = assigned_subject_ids(user)
            if not Subject.objects.filter(
                pk__in=assigned, branch=branch, semester=semester, name__iexact=subject_name, is_active=True,
            ).exists():
                raise serializers.ValidationError({"subject_name": "Select a subject assigned to your lecturer account."})

    @staticmethod
    def _resolve_typed_unit(validated, user):
        branch = validated.pop("branch")
        academic_year = validated.pop("academic_year")
        semester = validated.pop("semester")
        subject_name = validated.pop("subject_name")
        unit_title = validated.pop("unit_title")
        if semester.year_id != academic_year.id:
            raise serializers.ValidationError({"semester": "The selected semester does not belong to this year."})
        subject_query = Subject.objects.filter(
            branch=branch, semester=semester, name__iexact=subject_name,
        )
        if user.role == "lecturer":
            subject_query = subject_query.filter(pk__in=assigned_subject_ids(user), is_active=True)
        subject = subject_query.first()
        if subject is None:
            code_name = re.sub(r"[^A-Z0-9]+", "", subject_name.upper())[:18] or "SUBJECT"
            suffix = hashlib.sha256(
                f"{branch.pk}:{semester.pk}:{subject_name.casefold()}".encode("utf-8")
            ).hexdigest()[:8].upper()
            code = f"{code_name}-{suffix}"
            subject, _ = Subject.objects.get_or_create(
                branch=branch, semester=semester, code=code,
                defaults={"name": subject_name, "is_active": False},
            )
            if subject.name.casefold() != subject_name.casefold():
                raise serializers.ValidationError({"subject_name": "A conflicting subject code already exists."})

        subject = Subject.objects.select_for_update().get(pk=subject.pk)
        unit = Unit.objects.filter(subject=subject, title__iexact=unit_title).first()
        if unit is None:
            number = Unit.objects.filter(subject=subject).aggregate(Max("number"))["number__max"] or 0
            unit = Unit.objects.create(subject=subject, number=number + 1, title=unit_title, is_active=False)
        return unit

    def _apply_file(self, note, upload, digest):
        note.original_filename = upload.name[:255]
        note.file_size = upload.size
        note.checksum = digest
        note.page_count = pdf_page_count(upload)

    @transaction.atomic
    def create(self, validated):
        upload = validated.pop("file")
        digest = validated.pop("_checksum")
        request = self.context["request"]
        unit = validated.pop("unit", None)
        if unit is None:
            unit = self._resolve_typed_unit(validated, request.user)
        else:
            validated.pop("branch", None)
            validated.pop("academic_year", None)
            validated.pop("semester", None)
            validated.pop("subject_name", None)
            validated.pop("unit_title", None)
        if NotePDF.objects.filter(unit=unit, title__iexact=validated["title"]).exists():
            raise serializers.ValidationError({"title": "A PDF with this title already exists in this unit."})
        if NotePDF.objects.filter(unit=unit, checksum=digest).exists():
            raise serializers.ValidationError({"file": "This exact file is already uploaded to this unit."})
        note = NotePDF(**validated, unit=unit, uploaded_by=request.user)
        self._apply_file(note, upload, digest)
        note.file = upload
        note.save()
        log_history(note, UploadHistory.Action.UPLOADED, request.user)
        self._after_save(note, created=True)
        return note

    @transaction.atomic
    def update(self, instance, validated):
        request = self.context["request"]
        for field in ("branch", "academic_year", "semester", "subject_name", "unit_title"):
            validated.pop(field, None)
        upload = validated.pop("file", None)
        digest = validated.pop("_checksum", None)
        was_published = instance.is_published
        old_file = instance.file if upload else None
        for key, value in validated.items():
            setattr(instance, key, value)
        if upload:
            self._apply_file(instance, upload, digest)
            instance.file = upload
        instance.save()
        if old_file:
            transaction.on_commit(lambda: old_file.storage.delete(old_file.name))
            log_history(instance, UploadHistory.Action.REPLACED, request.user)
        elif was_published != instance.is_published:
            action = UploadHistory.Action.PUBLISHED if instance.is_published else UploadHistory.Action.UNPUBLISHED
            log_history(instance, action, request.user)
        else:
            log_history(instance, UploadHistory.Action.UPDATED, request.user)
        self._after_save(instance, created=False, reindex=bool(upload), became_published=instance.is_published and not was_published)
        return instance

    def _after_save(self, note, created, reindex=True, became_published=False):
        if reindex:
            try:
                from apps.ai_assistant.services import index_note

                index_note(note)
            except Exception:  # noqa: BLE001 - indexing must never block uploads
                logger.exception("Could not index note %s for the AI assistant", note.pk)
        if note.is_published and (created or became_published):
            from apps.notifications.services import notify_new_note

            notify_new_note(note, self.context["request"].user)


class UploadHistorySerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True, default=None)
    action_display = serializers.CharField(source="get_action_display", read_only=True)

    class Meta:
        model = UploadHistory
        fields = ["id", "note", "note_title", "context", "filename", "action", "action_display", "user_name",
                  "created_at"]
