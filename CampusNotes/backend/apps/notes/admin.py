from django.contrib import admin

from .models import NotePDF, UploadHistory

admin.site.register(NotePDF)
admin.site.register(UploadHistory)
