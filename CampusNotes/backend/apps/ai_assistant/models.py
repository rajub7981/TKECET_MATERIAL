from django.db import models


class NoteChunk(models.Model):
    """Text chunks of a note PDF, used for retrieval-augmented answers."""

    note = models.ForeignKey("notes.NotePDF", on_delete=models.CASCADE, related_name="chunks")
    index = models.PositiveIntegerField()
    page = models.PositiveIntegerField(default=0)
    text = models.TextField()

    class Meta:
        ordering = ["note_id", "index"]
        constraints = [models.UniqueConstraint(fields=["note", "index"], name="uniq_note_chunk")]
