from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.common.permissions import IsStudentOrLecturer
from apps.notes.access import notes_for_user

from . import services
from .models import NoteChunk


class AskSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=2000, allow_blank=True, required=False, default="")
    mode = serializers.ChoiceField(choices=list(services.MODE_INSTRUCTIONS), default="ask")
    note = serializers.IntegerField(required=False)
    unit = serializers.IntegerField(required=False)
    subject = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if not any(k in attrs for k in ("note", "unit", "subject")):
            raise serializers.ValidationError("Select a subject, unit or PDF for the assistant to read.")
        if attrs["mode"] in ("ask", "explain", "steps") and not attrs["message"].strip():
            raise serializers.ValidationError({"message": "Please type your question."})
        return attrs


class AIStatusView(APIView):
    permission_classes = [IsStudentOrLecturer]

    def get(self, request):
        return Response({"llm_enabled": services.ai_enabled()})


class AskView(APIView):
    permission_classes = [IsStudentOrLecturer]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai"

    def post(self, request):
        s = AskSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        notes = notes_for_user(request.user)
        if "note" in d:
            notes = notes.filter(pk=get_object_or_404(notes, pk=d["note"]).pk)
        elif "unit" in d:
            notes = notes.filter(unit_id=d["unit"])
        else:
            notes = notes.filter(subject_id=d["subject"])
        chunks = list(NoteChunk.objects.filter(note__in=notes).select_related("note__unit").order_by("note_id", "index"))
        if not chunks:
            return Response({"answer": NOT_ENOUGH_NO_NOTES, "sources": [], "llm_used": False})

        mode, message = d["mode"], d["message"].strip()
        if mode in ("ask", "explain", "steps"):
            picked = services.retrieve(chunks, message, k=6)
        else:  # summarize / mcq / practice use broad coverage (bounded)
            picked, total = [], 0
            for c in services.retrieve(chunks, message, k=8) if message else []:
                picked.append(c)
            for c in chunks:
                if len(picked) >= 10 or total > 9000:
                    break
                if c not in picked:
                    picked.append(c)
                total += len(c.text)
        if not picked:
            return Response({"answer": services.NOT_ENOUGH, "sources": [], "llm_used": False})

        sources = [{"n": i, "note": c.note_id, "title": c.note.title, "unit": c.note.unit.number, "page": c.page,
                    "excerpt": c.text[:400]} for i, c in enumerate(picked, 1)]
        if not services.ai_enabled():
            body = "\n\n".join(f"[{x['n']}] ({x['title']}, p.{x['page']}) {x['excerpt']}" for x in sources[:4])
            return Response({
                "answer": "The AI provider is not configured on this server, so here are the most relevant passages "
                          "from your notes:\n\n" + body,
                "sources": sources, "llm_used": False,
            })
        context = "\n\n".join(f"[{x['n']}] ({x['title']}, page {x['page']}): {c.text}" for x, c in zip(sources, picked))
        prompt = (f"Task: {services.MODE_INSTRUCTIONS[mode]}\nStudent request: {message or '(none)'}\n\n"
                  f"Excerpts from the uploaded notes:\n{context}")
        try:
            answer = services.call_llm(services.SYSTEM, prompt)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=502)
        return Response({"answer": answer, "sources": sources, "llm_used": True})


NOT_ENOUGH_NO_NOTES = ("No searchable text was found for the selected material. Notes may be unpublished, not "
                       "indexed yet, or scanned images. " + services.NOT_ENOUGH)
