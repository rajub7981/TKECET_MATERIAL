import uuid

from django.conf import settings
from django.db import models

from apps.academics.models import TimeStamped


def note_upload_path(instance, filename):
    branch = instance.branch.code if instance.branch_id else "misc"
    return f"notes/{branch}/{instance.subject_id}/{uuid.uuid4().hex}.pdf"


class NotePDF(TimeStamped):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    keywords = models.CharField(max_length=300, blank=True)
    file = models.FileField(upload_to=note_upload_path, max_length=255)
    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveBigIntegerField(default=0)
    page_count = models.PositiveIntegerField(default=0)
    checksum = models.CharField(max_length=64, db_index=True, blank=True)

    # Linked to the full hierarchy (kept in sync with `unit` on save)
    branch = models.ForeignKey("academics.Branch", on_delete=models.CASCADE, related_name="notes")
    academic_year = models.ForeignKey("academics.AcademicYear", on_delete=models.CASCADE, related_name="notes")
    semester = models.ForeignKey("academics.Semester", on_delete=models.CASCADE, related_name="notes")
    subject = models.ForeignKey("academics.Subject", on_delete=models.CASCADE, related_name="notes")
    unit = models.ForeignKey("academics.Unit", on_delete=models.CASCADE, related_name="notes")

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="uploaded_notes"
    )
    is_published = models.BooleanField(default=True, db_index=True)
    view_count = models.PositiveIntegerField(default=0)
    download_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["unit__number", "-created_at"]
        constraints = [models.UniqueConstraint(fields=["unit", "title"], name="uniq_note_title_per_unit")]
        indexes = [
            models.Index(fields=["subject", "is_published"]),
            models.Index(fields=["branch", "academic_year", "semester"]),
            models.Index(fields=["-created_at"]),
        ]

    def sync_hierarchy(self):
        unit = self.unit
        subject = unit.subject
        self.subject = subject
        self.branch = subject.branch
        self.semester = subject.semester
        self.academic_year = subject.semester.year

    def save(self, *args, **kwargs):
        self.sync_hierarchy()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class UploadHistory(models.Model):
    class Action(models.TextChoices):
        UPLOADED = "uploaded", "Uploaded"
        REPLACED = "replaced", "File replaced"
        UPDATED = "updated", "Metadata updated"
        PUBLISHED = "published", "Published"
        UNPUBLISHED = "unpublished", "Unpublished"
        DELETED = "deleted", "Deleted"

    note = models.ForeignKey(NotePDF, on_delete=models.SET_NULL, null=True, blank=True, related_name="history")
    note_title = models.CharField(max_length=200)
    context = models.CharField(max_length=300, blank=True)  # "CSE · CS301 · Unit 2"
    filename = models.CharField(max_length=255, blank=True)
    action = models.CharField(max_length=12, choices=Action.choices)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "upload history"
