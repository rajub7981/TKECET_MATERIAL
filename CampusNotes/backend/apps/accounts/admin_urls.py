from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("students", views.StudentAdminViewSet, basename="admin-student")
router.register("lecturers", views.LecturerAdminViewSet, basename="admin-lecturer")
router.register("assignments", views.AssignmentViewSet, basename="admin-assignment")

urlpatterns = [path("", include(router.urls))]
