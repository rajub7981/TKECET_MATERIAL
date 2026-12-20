import re

from django.db.models import Q
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import AcademicYear, Branch, Semester, Unit
from apps.academics.serializers import (
    AcademicYearSerializer, BranchSerializer, SemesterSerializer, SubjectSerializer, UnitSerializer,
)
from apps.academics.views import subjects_with_counts
from apps.accounts.serializers import AssignmentSerializer, UserSerializer
from apps.bookmarks.models import Bookmark, RecentlyViewed
from apps.common.permissions import IsLecturerRole, IsStudentRole
from apps.notifications.serializers import NotificationSerializer
from apps.notifications.services import notifications_for_user
from apps.question_papers.models import QuestionPaper
from apps.question_papers.serializers import QuestionPaperSerializer

from .access import bookmarked_ids, notes_for_user
from .serializers import NoteSerializer


class StudentDashboardView(APIView):
    permission_classes = [IsStudentRole]

    def get(self, request):
        user = request.user
        profile = user.student_profile
        ctx = {"bookmarked_ids": bookmarked_ids(user), "request": request}
        notes = notes_for_user(user)
        notifs = notifications_for_user(user)
        recent = [r.note for r in RecentlyViewed.objects.filter(user=user, note__in=notes).select_related(
            "note__branch", "note__academic_year", "note__semester__year", "note__subject", "note__unit",
            "note__uploaded_by")[:5]]
        marks = [b.note for b in Bookmark.objects.filter(user=user, note__in=notes).select_related(
            "note__branch", "note__academic_year", "note__semester__year", "note__subject", "note__unit",
            "note__uploaded_by")[:5]]
        subjects = subjects_with_counts(user).filter(branch=profile.branch, semester=profile.semester)
        papers = QuestionPaper.objects.filter(branch=profile.branch, semester=profile.semester,
                                              subject__is_active=True).select_related(
            "branch", "academic_year", "semester", "subject")[:4]
        return Response({
            "user": UserSerializer(user).data,
            "stats": {
                "subjects": subjects.count(),
                "bookmarks": Bookmark.objects.filter(user=user).count(),
                "recent": RecentlyViewed.objects.filter(user=user).count(),
                "unread_notifications": notifs.filter(is_read=False).count(),
                "available_notes": notes.filter(branch=profile.branch, semester=profile.semester).count(),
            },
            "subjects": SubjectSerializer(subjects, many=True).data,
            "recent": NoteSerializer(recent, many=True, context=ctx).data,
            "bookmarks": NoteSerializer(marks, many=True, context=ctx).data,
            "latest": NoteSerializer(notes.order_by("-created_at")[:5], many=True, context=ctx).data,
            "notifications": NotificationSerializer(notifs[:5], many=True).data,
            "question_papers": QuestionPaperSerializer(papers, many=True).data,
        })


class LecturerDashboardView(APIView):
    permission_classes = [IsLecturerRole]

    def get(self, request):
        user = request.user
        profile = user.lecturer_profile
        assignments = profile.assignments.select_related("subject__branch", "subject__semester__year", "lecturer__user")
        subjects = subjects_with_counts(user)
        notes = notes_for_user(user)
        notifs = notifications_for_user(user)
        branches = sorted({a.subject.branch.code for a in assignments})
        return Response({
            "user": UserSerializer(user).data,
            "stats": {
                "subjects": subjects.count(),
                "branches": len(branches),
                "notes": notes.count(),
                "unread_notifications": notifs.filter(is_read=False).count(),
            },
            "branches": branches,
            "subjects": SubjectSerializer(subjects, many=True).data,
            "assignments": AssignmentSerializer(assignments, many=True).data,
            "latest": NoteSerializer(notes.order_by("-created_at")[:6], many=True).data,
            "notifications": NotificationSerializer(notifs[:5], many=True).data,
        })


class SearchView(APIView):
    """Global search: branches, years, semesters, subjects, units, PDFs."""

    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        empty = {"branches": [], "years": [], "semesters": [], "subjects": [], "units": [], "notes": []}
        if len(q) < 2:
            return Response(empty)
        user = request.user
        subjects = subjects_with_counts(user).filter(
            Q(name__icontains=q) | Q(code__icontains=q) | Q(keywords__icontains=q) | Q(description__icontains=q)
            | Q(branch__code__icontains=q))[:20]
        units = Unit.objects.select_related("subject").filter(
            Q(title__icontains=q) | Q(description__icontains=q),
            subject__in=subjects_with_counts(user))[:20]
        notes = notes_for_user(user).filter(
            Q(title__icontains=q) | Q(description__icontains=q) | Q(keywords__icontains=q))[:20]
        branches = Branch.objects.filter(is_active=True).filter(Q(code__icontains=q) | Q(name__icontains=q))[:10]
        years = AcademicYear.objects.filter(is_active=True, name__icontains=q)
        semesters = []
        if re.search(r"sem", q, re.I):
            digits = re.findall(r"\d", q)
            sems = Semester.objects.select_related("year").filter(is_active=True)
            semesters = [s for s in sems if not digits or str(s.overall_number) == digits[0]]
        return Response({
            "branches": BranchSerializer(branches, many=True).data,
            "years": AcademicYearSerializer(years, many=True).data,
            "semesters": SemesterSerializer(semesters, many=True).data,
            "subjects": SubjectSerializer(subjects, many=True).data,
            "units": UnitSerializer(units, many=True).data,
            "notes": NoteSerializer(notes, many=True, context={"bookmarked_ids": bookmarked_ids(user)}).data,
        })
