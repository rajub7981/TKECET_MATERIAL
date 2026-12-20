from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import LecturerProfile, LecturerSubjectAssignment, StudentProfile, User


@admin.register(User)
class CampusUserAdmin(UserAdmin):
    list_display = ("username", "email", "role", "is_active")
    list_filter = ("role", "is_active")
    fieldsets = UserAdmin.fieldsets + (("CampusNotes", {"fields": ("role", "phone")}),)


admin.site.register(StudentProfile)
admin.site.register(LecturerProfile)
admin.site.register(LecturerSubjectAssignment)
