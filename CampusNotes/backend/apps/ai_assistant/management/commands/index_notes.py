from django.core.management.base import BaseCommand

from apps.ai_assistant.services import index_note
from apps.notes.models import NotePDF


class Command(BaseCommand):
    help = "(Re)build the AI search index for all uploaded notes."

    def handle(self, *args, **opts):
        for note in NotePDF.objects.all():
            n = index_note(note)
            self.stdout.write(f"{note.title}: {n} chunks")
