from django.conf import settings
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import AcademicYear, Branch, Semester, Subject, Unit
from apps.academics.serializers import SubjectSerializer
from apps.academics.views import is_admin, visible_subjects
from apps.common.files import stream_pdf
from apps.common.pagination import StandardPagination
from apps.common.permissions import CanReadAndSubmitNotes, IsAdminRole, IsStudentOrLecturer

from .access import bookmarked_ids, notes_for_user
from .models import NotePDF, UploadHistory
from .serializers import (
    NoteSerializer, NoteWriteSerializer, UploadHistorySerializer, log_history,
)


class NoteViewSet(viewsets.ModelViewSet):
    permission_classes = [CanReadAndSubmitNotes]
    pagination_class = StandardPagination
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = notes_for_user(self.request.user)
        p = self.request.query_params
        for param, lookup in (("unit", "unit_id"), ("subject", "subject_id"), ("branch", "branch_id"),
                              ("year", "academic_year__number"), ("semester", "semester__number")):
            if p.get(param):
                qs = qs.filter(**{lookup: p[param]})
        if p.get("q"):
            q = p["q"]
            qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q) | Q(keywords__icontains=q)
                           | Q(subject__name__icontains=q) | Q(unit__title__icontains=q))
        if is_admin(self.request.user) and p.get("published") in ("true", "false"):
            qs = qs.filter(is_published=p["published"] == "true")
        return qs.order_by("-created_at") if p.get("ordering") == "latest" else qs

    def get_serializer_class(self):
        return NoteWriteSerializer if self.action in ("create", "update", "partial_update") else NoteSerializer

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["bookmarked_ids"] = bookmarked_ids(self.request.user)
        return ctx

    def _read_response(self, note, status=200):
        note = NotePDF.objects.select_related(
            "branch", "academic_year", "semester__year", "subject", "unit", "uploaded_by"
        ).get(pk=note.pk)
        return Response(NoteSerializer(note, context=self.get_serializer_context()).data, status=status)

    def create(self, request, *args, **kwargs):
        serializer = NoteWriteSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        return self._read_response(serializer.save(), 201)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        serializer = NoteWriteSerializer(self.get_object(), data=request.data, partial=partial,
                                         context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        return self._read_response(serializer.save())

    def perform_destroy(self, instance):
        log_history(instance, UploadHistory.Action.DELETED, self.request.user)
        stored = instance.file
        instance.delete()
        stored.storage.delete(stored.name)

    @action(detail=False, methods=["get"])
    def latest(self, request):
        qs = notes_for_user(request.user).order_by("-created_at")[:10]
        return Response(NoteSerializer(qs, many=True, context=self.get_serializer_context()).data)

    @action(detail=True, methods=["get"], url_path="file")
    def file(self, request, pk=None):
        """Authenticated PDF stream. ?download=1 forces download and is logged."""
        note = self.get_object()
        download = request.query_params.get("download") in ("1", "true")
        if download:
            from apps.analytics.models import DownloadLog

            NotePDF.objects.filter(pk=note.pk).update(download_count=F("download_count") + 1)
            DownloadLog.objects.create(user=request.user, note=note)
        else:
            NotePDF.objects.filter(pk=note.pk).update(view_count=F("view_count") + 1)
            if request.user.role == "student":
                from apps.bookmarks.models import RecentlyViewed

                RecentlyViewed.objects.update_or_create(user=request.user, note=note)
        return stream_pdf(note.file, note.original_filename, download=download)


class SubjectNotesView(APIView):
    """Subject page payload: subject info + every unit with its PDFs (or none)."""

    def get(self, request, pk):
        from apps.academics.views import subjects_with_counts

        subject = get_object_or_404(subjects_with_counts(request.user), pk=pk)
        notes = notes_for_user(request.user).filter(subject=subject)
        ctx = {"bookmarked_ids": bookmarked_ids(request.user), "request": request}
        by_unit = {}
        for note in notes.order_by("title"):
            by_unit.setdefault(note.unit_id, []).append(NoteSerializer(note, context=ctx).data)
        units_qs = Unit.objects.filter(subject=subject)
        if not is_admin(request.user):
            units_qs = units_qs.filter(is_active=True)
        units = [
            {"id": u.id, "number": u.number, "title": u.title, "description": u.description,
             "notes": by_unit.get(u.id, [])}
            for u in units_qs.order_by("number")
        ]
        return Response({"subject": SubjectSerializer(subject).data, "units": units})


class UploadHistoryView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        qs = UploadHistory.objects.select_related("user")[:200]
        return Response(UploadHistorySerializer(qs, many=True).data)


class UploadOptionsView(APIView):
    permission_classes = [IsStudentOrLecturer]

    def get(self, request):
        user = request.user
        if user.role == "student":
            branches = Branch.objects.filter(is_active=True)
            years = AcademicYear.objects.filter(is_active=True)
            semesters = Semester.objects.filter(is_active=True, year__is_active=True)
            subjects = Subject.objects.filter(
                is_active=True,
                branch__is_active=True,
                semester__is_active=True,
                semester__year__is_active=True,
            )
        else:
            subjects = visible_subjects(user).filter(semester__is_active=True, semester__year__is_active=True)
            branches = Branch.objects.filter(pk__in=subjects.values_list("branch_id", flat=True)).distinct()
            years = AcademicYear.objects.filter(
                pk__in=subjects.values_list("semester__year_id", flat=True)
            ).distinct()
            semesters = Semester.objects.filter(pk__in=subjects.values_list("semester_id", flat=True)).distinct()

        subjects = subjects.select_related("branch", "semester__year").order_by(
            "branch__display_order", "semester__year__number", "semester__number", "name"
        )
        subject_ids = subjects.values_list("id", flat=True)
        return Response({
            "max_upload_mb": settings.MAX_UPLOAD_MB,
            "branches": [{"id": b.id, "code": b.code, "name": b.name} for b in branches.order_by("display_order")],
            "years": [{"id": y.id, "number": y.number, "name": y.name} for y in years.order_by("number")],
            "semesters": [{"id": s.id, "year": s.year_id, "number": s.number} for s in semesters.order_by(
                "year__number", "number"
            )],
            "subjects": [{
                "id": s.id, "code": s.code, "name": s.name, "branch": s.branch_id,
                "semester": s.semester_id, "year": s.semester.year_id,
            } for s in subjects],
            "units": [{
                "id": u.id, "subject": u.subject_id, "number": u.number, "title": u.title,
            } for u in Unit.objects.filter(
                subject_id__in=subject_ids, is_active=True
            ).order_by("subject_id", "number")],
        })
