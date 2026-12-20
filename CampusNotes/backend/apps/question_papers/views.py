from django.db.models import F
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from apps.academics.views import is_admin
from apps.common.files import stream_pdf
from apps.common.pagination import StandardPagination
from apps.common.permissions import IsAdminOrReadOnly

from .models import QuestionPaper
from .serializers import QuestionPaperSerializer


class QuestionPaperViewSet(viewsets.ModelViewSet):
    serializer_class = QuestionPaperSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = StandardPagination
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user
        qs = QuestionPaper.objects.select_related("branch", "academic_year", "semester", "subject")
        if not is_admin(user):
            qs = qs.filter(subject__is_active=True, branch__is_active=True)
            if user.role == "lecturer":
                from apps.academics.views import assigned_subject_ids

                qs = qs.filter(subject_id__in=assigned_subject_ids(user))
        p = self.request.query_params
        for param, lookup in (("branch", "branch_id"), ("year", "academic_year__number"),
                              ("semester", "semester__number"), ("subject", "subject_id"),
                              ("exam_type", "exam_type"), ("exam_year", "exam_year")):
            if p.get(param):
                qs = qs.filter(**{lookup: p[param]})
        if p.get("q"):
            qs = qs.filter(title__icontains=p["q"])
        return qs

    @action(detail=True, methods=["get"], url_path="file")
    def file(self, request, pk=None):
        paper = self.get_object()
        download = request.query_params.get("download") in ("1", "true")
        if download:
            from apps.analytics.models import DownloadLog

            QuestionPaper.objects.filter(pk=paper.pk).update(download_count=F("download_count") + 1)
            DownloadLog.objects.create(user=request.user, paper=paper)
        return stream_pdf(paper.file, paper.original_filename, download=download)

    def perform_destroy(self, instance):
        stored = instance.file
        instance.delete()
        stored.storage.delete(stored.name)
