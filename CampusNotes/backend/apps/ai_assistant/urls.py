from django.urls import path

from . import views

urlpatterns = [path("status/", views.AIStatusView.as_view()), path("ask/", views.AskView.as_view())]
