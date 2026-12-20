from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", health),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/admin/", include("apps.accounts.admin_urls")),
    path("api/academics/", include("apps.academics.urls")),
    path("api/notes/", include("apps.notes.urls")),
    path("api/question-papers/", include("apps.question_papers.urls")),
    path("api/", include("apps.bookmarks.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
    path("api/admin/", include("apps.analytics.urls")),
    path("api/ai/", include("apps.ai_assistant.urls")),
    path("api/", include("apps.notes.dashboard_urls")),
]
