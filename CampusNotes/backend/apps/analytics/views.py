from datetime import timedelta

from django.conf import settings
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import Branch, Subject, Unit
from apps.accounts.models import User
from apps.bookmarks.models import RecentlyViewed
from apps.common.permissions import IsAdminRole
from apps.notes.models import NotePDF
from apps.question_papers.models import QuestionPaper

from .models import DownloadLog


class AdminStatsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        downloads = (NotePDF.objects.aggregate(t=Sum("download_count"))["t"] or 0) + (
            QuestionPaper.objects.aggregate(t=Sum("download_count"))["t"] or 0)
        return Response({
            "total_students": User.objects.filter(role="student").count(),
            "total_lecturers": User.objects.filter(role="lecturer").count(),
            "total_branches": Branch.objects.count(),
            "total_subjects": Subject.objects.count(),
            "total_units": Unit.objects.count(),
            "total_notes": NotePDF.objects.count(),
            "total_question_papers": QuestionPaper.objects.count(),
            "total_downloads": downloads,
        })


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = timezone.now()
        since = now - timedelta(days=13)
        per_day = {
            row["day"]: row["n"]
            for row in DownloadLog.objects.filter(created_at__gte=since.replace(hour=0, minute=0, second=0))
            .annotate(day=TruncDate("created_at")).values("day").annotate(n=Count("id"))
        }
        series = []
        for i in range(14):
            day = (since + timedelta(days=i)).date()
            series.append({"date": day.isoformat(), "downloads": per_day.get(day, 0)})

        def note_rows(field):
            return [
                {"id": n.id, "title": n.title, "subject": n.subject.name, "branch": n.branch.code,
                 "count": getattr(n, field)}
                for n in NotePDF.objects.select_related("subject", "branch").order_by(f"-{field}")[:8]
                if getattr(n, field) > 0
            ]

        week = now - timedelta(days=7)
        top_students = (
            User.objects.filter(role="student")
            .annotate(
                views=Count("recent_views", distinct=True),
                downloads=Count("download_logs", distinct=True),
            )
            .order_by("-downloads", "-views")[:8]
        )
        return Response({
            "downloads_by_day": series,
            "most_downloaded": note_rows("download_count"),
            "most_viewed": note_rows("view_count"),
            "notes_by_branch": list(
                Branch.objects.annotate(n=Count("notes")).order_by("-n").values("code", "n")),
            "active_students_7d": RecentlyViewed.objects.filter(viewed_at__gte=week).values("user").distinct().count(),
            "top_students": [
                {"id": s.id, "name": s.full_name, "student_id": getattr(getattr(s, "student_profile", None), "student_id", ""),
                 "views": s.views, "downloads": s.downloads}
                for s in top_students if s.views or s.downloads
            ],
        })


class SystemInfoView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response({
            "max_upload_mb": settings.MAX_UPLOAD_MB,
            "registration_open": settings.ALLOW_STUDENT_REGISTRATION,
            "database_engine": settings.DATABASES["default"]["ENGINE"].rsplit(".", 1)[-1],
            "ai_provider": settings.AI_PROVIDER or None,
            "ai_enabled": bool(settings.AI_PROVIDER and settings.AI_API_KEY and settings.AI_MODEL),
            "access_token_minutes": int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds() // 60),
        })
