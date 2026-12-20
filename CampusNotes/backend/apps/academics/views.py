from django.db.models import Count, Q
from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsAdminOrReadOnly

from .models import AcademicYear, Branch, Semester, Subject, Unit
from .serializers import (
    AcademicYearSerializer, BranchSerializer, SemesterSerializer, SubjectSerializer, UnitSerializer,
)


def is_admin(user):
    return getattr(user, "role", None) == "admin"


def assigned_subject_ids(user):
    profile = getattr(user, "lecturer_profile", None)
    if not profile:
        return []
    return list(profile.assignments.values_list("subject_id", flat=True))


def visible_subjects(user):
    """Subjects a user is allowed to browse."""
    qs = Subject.objects.select_related("branch", "semester__year")
    if is_admin(user):
        return qs
    qs = qs.filter(is_active=True, branch__is_active=True)
    if user.role == "lecturer":
        qs = qs.filter(pk__in=assigned_subject_ids(user))
    return qs


def subjects_with_counts(user):
    unit_filter = None if is_admin(user) else Q(units__is_active=True)
    pdf_filter = None if is_admin(user) else Q(units__notes__is_published=True)
    if not is_admin(user):
        pdf_filter &= Q(units__is_active=True)
    return visible_subjects(user).annotate(
        units_count=Count("units", filter=unit_filter, distinct=True),
        pdf_count=Count("units__notes", filter=pdf_filter, distinct=True),
    )


class BranchViewSet(viewsets.ModelViewSet):
    serializer_class = BranchSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = Branch.objects.all()
        return qs if is_admin(self.request.user) else qs.filter(is_active=True)


class AcademicYearViewSet(viewsets.ModelViewSet):
    serializer_class = AcademicYearSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = AcademicYear.objects.all()
        return qs if is_admin(self.request.user) else qs.filter(is_active=True)


class SemesterViewSet(viewsets.ModelViewSet):
    serializer_class = SemesterSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = Semester.objects.select_related("year")
        if not is_admin(self.request.user):
            qs = qs.filter(is_active=True, year__is_active=True)
        year = self.request.query_params.get("year")  # academic year id
        if year:
            qs = qs.filter(year_id=year)
        year_number = self.request.query_params.get("year_number")
        if year_number:
            qs = qs.filter(year__number=year_number)
        return qs


class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = subjects_with_counts(self.request.user)
        p = self.request.query_params
        if p.get("branch"):
            qs = qs.filter(branch_id=p["branch"])
        if p.get("year"):  # year number 1-4
            qs = qs.filter(semester__year__number=p["year"])
        if p.get("semester"):  # semester number 1-2 within year
            qs = qs.filter(semester__number=p["semester"])
        if p.get("semester_id"):
            qs = qs.filter(semester_id=p["semester_id"])
        if p.get("q"):
            q = p["q"]
            qs = qs.filter(Q(name__icontains=q) | Q(code__icontains=q) | Q(keywords__icontains=q))
        return qs.order_by("semester__year__number", "semester__number", "name")


class UnitViewSet(viewsets.ModelViewSet):
    serializer_class = UnitSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        pdf_filter = None if is_admin(user) else Q(notes__is_published=True)
        qs = Unit.objects.select_related("subject").filter(subject__in=visible_subjects(user)).annotate(
            pdf_count=Count("notes", filter=pdf_filter, distinct=True)
        )
        if not is_admin(user):
            qs = qs.filter(is_active=True)
        subject = self.request.query_params.get("subject")
        if subject:
            qs = qs.filter(subject_id=subject)
        return qs.order_by("subject_id", "number")


class OverviewView(APIView):
    """Year -> semester cards (with subject/unit counts) for one branch: powers the
    'Academic Year & Semester' screen."""

    def get(self, request):
        branch_id = request.query_params.get("branch")
        years = AcademicYear.objects.filter(is_active=True).prefetch_related("semesters")
        subject_filter = Q(is_active=True)
        if branch_id:
            subject_filter &= Q(branch_id=branch_id)
        data = []
        for year in years:
            semesters = []
            for sem in year.semesters.filter(is_active=True):
                subjects = Subject.objects.filter(semester=sem).filter(subject_filter)
                semesters.append({
                    "id": sem.id,
                    "number": sem.number,
                    "overall_number": sem.overall_number,
                    "subject_count": subjects.count(),
                    "unit_count": Unit.objects.filter(subject__in=subjects, is_active=True).count(),
                })
            data.append({"id": year.id, "number": year.number, "name": year.name, "semesters": semesters})
        return Response(data)
