from django.urls import include, path
from rest_framework.routers import SimpleRouter

from .views import NoteViewSet, SubjectNotesView, UploadHistoryView, UploadOptionsView

router = SimpleRouter()
router.register("", NoteViewSet, basename="note")

urlpatterns = [
    path("history/", UploadHistoryView.as_view()),
    path("subject/<int:pk>/", SubjectNotesView.as_view()),
    path("upload-options/", UploadOptionsView.as_view()),
    path("", include(router.urls)),
]
