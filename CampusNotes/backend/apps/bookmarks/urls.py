from django.urls import path

from . import views

urlpatterns = [
    path("bookmarks/", views.BookmarkListView.as_view()),
    path("bookmarks/<int:note_id>/", views.BookmarkDeleteView.as_view()),
    path("recent/", views.RecentlyViewedView.as_view()),
]
