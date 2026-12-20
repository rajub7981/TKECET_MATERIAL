from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("manage", views.NotificationAdminViewSet, basename="notification-admin")

urlpatterns = [
    path("", views.MyNotificationsView.as_view()),
    path("unread-count/", views.UnreadCountView.as_view()),
    path("read-all/", views.MarkAllReadView.as_view()),
    path("<int:pk>/read/", views.MarkReadView.as_view()),
    path("", include(router.urls)),
]
