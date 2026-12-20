import uuid

from django.conf import settings
from django.db import models

from apps.academics.models import TimeStamped


def paper_upload_path(instance, filename):
    return f"question_papers/{instance.branch.code}/{uuid.uuid4().hex}.pdf"


class QuestionPaper(TimeStamped):
    class ExamType(models.TextChoices):
        MID1 = "mid1", "Mid-Term 1"
        MID2 = "mid2", "Mid-Term 2"
        SEMESTER = "semester", "Semester End"
        SUPPLY = "supplementary", "Supplementary"
        MODEL = "model", "Model Paper"

    title = models.CharField(max_length=200)
    branch = models.ForeignKey("academics.Branch", on_delete=models.CASCADE, related_name="question_papers")
    academic_year = models.ForeignKey("academics.AcademicYear", on_delete=models.CASCADE, related_name="+")
    semester = models.ForeignKey("academics.Semester", on_delete=models.CASCADE, related_name="question_papers")
    subject = models.ForeignKey("academics.Subject", on_delete=models.CASCADE, related_name="question_papers")
    exam_type = models.CharField(max_length=15, choices=ExamType.choices, default=ExamType.SEMESTER)
    exam_year = models.PositiveSmallIntegerField()
    file = models.FileField(upload_to=paper_upload_path, max_length=255)
    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveBigIntegerField(default=0)
    checksum = models.CharField(max_length=64, blank=True)
    download_count = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name="+")

    class Meta:
        ordering = ["-exam_year", "-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["subject", "exam_type", "exam_year", "title"], name="uniq_paper")
        ]
        indexes = [models.Index(fields=["branch", "academic_year", "semester"]), models.Index(fields=["subject"])]

    def save(self, *args, **kwargs):
        subject = self.subject
        self.branch = subject.branch
        self.semester = subject.semester
        self.academic_year = subject.semester.year
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title
