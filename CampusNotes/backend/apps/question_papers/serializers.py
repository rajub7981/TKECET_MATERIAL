from django.db import transaction
from rest_framework import serializers

from apps.common.files import humanize_size, sha256_of, validate_pdf_upload

from .models import QuestionPaper


class QuestionPaperSerializer(serializers.ModelSerializer):
    file = serializers.FileField(write_only=True, required=False)
    file_size_display = serializers.SerializerMethodField()
    exam_type_display = serializers.CharField(source="get_exam_type_display", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_code = serializers.CharField(source="subject.code", read_only=True)
    branch_code = serializers.CharField(source="branch.code", read_only=True)
    year_number = serializers.IntegerField(source="academic_year.number", read_only=True)
    semester_number = serializers.IntegerField(source="semester.number", read_only=True)

    class Meta:
        model = QuestionPaper
        fields = [
            "id", "title", "subject", "subject_name", "subject_code", "branch", "branch_code", "year_number",
            "semester", "semester_number", "exam_type", "exam_type_display", "exam_year", "file",
            "original_filename", "file_size", "file_size_display", "download_count", "created_at",
        ]
        read_only_fields = ["branch", "semester", "original_filename", "file_size", "download_count"]
        validators = []

    def get_file_size_display(self, obj):
        return humanize_size(obj.file_size)

    def validate_file(self, value):
        return validate_pdf_upload(value)

    def validate(self, attrs):
        if not self.instance and not attrs.get("file"):
            raise serializers.ValidationError({"file": "Please choose a PDF file to upload."})
        subject = attrs.get("subject") or self.instance.subject
        exam_type = attrs.get("exam_type") or getattr(self.instance, "exam_type", "semester")
        exam_year = attrs.get("exam_year") or getattr(self.instance, "exam_year", None)
        title = attrs.get("title") or getattr(self.instance, "title", "")
        dup = QuestionPaper.objects.filter(subject=subject, exam_type=exam_type, exam_year=exam_year, title__iexact=title)
        if self.instance:
            dup = dup.exclude(pk=self.instance.pk)
        if dup.exists():
            raise serializers.ValidationError("This question paper already exists.")
        return attrs

    @transaction.atomic
    def create(self, validated):
        upload = validated.pop("file")
        paper = QuestionPaper(**validated, uploaded_by=self.context["request"].user)
        paper.original_filename, paper.file_size, paper.checksum = upload.name[:255], upload.size, sha256_of(upload)
        paper.file = upload
        paper.save()
        return paper

    @transaction.atomic
    def update(self, instance, validated):
        upload = validated.pop("file", None)
        old = instance.file if upload else None
        for k, v in validated.items():
            setattr(instance, k, v)
        if upload:
            instance.original_filename, instance.file_size, instance.checksum = upload.name[:255], upload.size, sha256_of(upload)
            instance.file = upload
        instance.save()
        if old:
            transaction.on_commit(lambda: old.storage.delete(old.name))
        return instance
