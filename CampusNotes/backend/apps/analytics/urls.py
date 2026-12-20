from django.urls import path

from . import views

urlpatterns = [
    path("stats/", views.AdminStatsView.as_view()),
    path("analytics/", views.AdminAnalyticsView.as_view()),
    path("system/", views.SystemInfoView.as_view()),
]
