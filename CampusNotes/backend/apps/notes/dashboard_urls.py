from django.urls import path

from . import dashboard_views as v

urlpatterns = [
    path("student/dashboard/", v.StudentDashboardView.as_view()),
    path("lecturer/dashboard/", v.LecturerDashboardView.as_view()),
    path("search/", v.SearchView.as_view()),
]
