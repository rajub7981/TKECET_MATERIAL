from django.conf import settings
from django.db import models


class DownloadLog(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
                             related_name="download_logs")
    note = models.ForeignKey("notes.NotePDF", on_delete=models.SET_NULL, null=True, blank=True,
                             related_name="download_logs")
    paper = models.ForeignKey("question_papers.QuestionPaper", on_delete=models.SET_NULL, null=True, blank=True,
                              related_name="download_logs")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
