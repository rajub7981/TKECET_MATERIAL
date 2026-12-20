from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsStudentRole
from apps.notes.access import bookmarked_ids, notes_for_user
from apps.notes.serializers import NoteSerializer

from .models import Bookmark, RecentlyViewed


class BookmarkListView(APIView):
    permission_classes = [IsStudentRole]

    def get(self, request):
        visible = notes_for_user(request.user)
        notes = [b.note for b in Bookmark.objects.filter(user=request.user, note__in=visible)
                 .select_related("note__branch", "note__academic_year", "note__semester__year", "note__subject",
                                 "note__unit", "note__uploaded_by")]
        return Response(NoteSerializer(notes, many=True, context={"bookmarked_ids": bookmarked_ids(request.user)}).data)

    def post(self, request):
        note = get_object_or_404(notes_for_user(request.user), pk=request.data.get("note"))
        Bookmark.objects.get_or_create(user=request.user, note=note)
        return Response({"note": note.id, "is_bookmarked": True}, status=status.HTTP_201_CREATED)


class BookmarkDeleteView(APIView):
    permission_classes = [IsStudentRole]

    def delete(self, request, note_id):
        Bookmark.objects.filter(user=request.user, note_id=note_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RecentlyViewedView(APIView):
    permission_classes = [IsStudentRole]

    def get(self, request):
        visible = notes_for_user(request.user)
        rows = (RecentlyViewed.objects.filter(user=request.user, note__in=visible)
                .select_related("note__branch", "note__academic_year", "note__semester__year", "note__subject",
                                "note__unit", "note__uploaded_by")[:30])
        data = NoteSerializer([r.note for r in rows], many=True,
                              context={"bookmarked_ids": bookmarked_ids(request.user)}).data
        for item, row in zip(data, rows):
            item["viewed_at"] = row.viewed_at
        return Response(data)

    def delete(self, request):
        RecentlyViewed.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
