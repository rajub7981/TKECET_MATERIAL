from django.contrib import admin

from .models import Bookmark, RecentlyViewed

admin.site.register(Bookmark)
admin.site.register(RecentlyViewed)
