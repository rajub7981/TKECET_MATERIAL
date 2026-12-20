from django.contrib import admin

from .models import AcademicYear, Branch, Semester, Subject, Unit

for model in (Branch, AcademicYear, Semester, Subject, Unit):
    admin.site.register(model)
