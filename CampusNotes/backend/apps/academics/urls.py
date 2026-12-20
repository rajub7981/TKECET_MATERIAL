from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AcademicYearViewSet, BranchViewSet, OverviewView, SemesterViewSet, SubjectViewSet, UnitViewSet,
)

router = DefaultRouter()
router.register("branches", BranchViewSet, basename="branch")
router.register("years", AcademicYearViewSet, basename="year")
router.register("semesters", SemesterViewSet, basename="semester")
router.register("subjects", SubjectViewSet, basename="subject")
router.register("units", UnitViewSet, basename="unit")

urlpatterns = [path("overview/", OverviewView.as_view()), path("", include(router.urls))]
