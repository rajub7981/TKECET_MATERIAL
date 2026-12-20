from django.conf import settings
from django.contrib.auth import password_validation  # noqa: F401
from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings as jwt_settings
from rest_framework_simplejwt.tokens import RefreshToken

from apps.common.pagination import StandardPagination
from apps.common.permissions import IsAdminRole

from .models import LecturerProfile, LecturerSubjectAssignment, User
from .serializers import (
    AssignmentSerializer, ChangePasswordSerializer, LecturerWriteSerializer, ProfileUpdateSerializer,
    StudentRegisterSerializer, StudentWriteSerializer, UserSerializer,
)


def issue_tokens(user):
    refresh = RefreshToken.for_user(user)
    refresh["role"] = user.role
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


def touch_login(user):
    from django.utils import timezone

    user.last_login = timezone.now()
    user.save(update_fields=["last_login"])


class LoginView(APIView):
    """Sign in with Student ID / Hall Ticket / Employee ID / Username / Email + password."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        identifier = (request.data.get("identifier") or "").strip()
        password = request.data.get("password") or ""
        portal = (request.data.get("portal") or "").strip().lower()
        invalid = Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)
        if not identifier or not password:
            return Response({"detail": "Identifier and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        user = (
            User.objects.filter(
                Q(username__iexact=identifier)
                | Q(email__iexact=identifier)
                | Q(student_profile__student_id__iexact=identifier)
                | Q(lecturer_profile__employee_id__iexact=identifier)
            )
            .distinct()
            .first()
        )
        if user is None:
            User().set_password(password)  # equalise timing
            return invalid
        if not user.check_password(password):
            return invalid
        if not user.is_active:
            return Response({"detail": "This account has been deactivated. Contact the administrator."},
                            status=status.HTTP_403_FORBIDDEN)
        if portal and portal != user.role:
            return invalid  # do not reveal that the account exists under another role
        touch_login(user)
        return Response({**issue_tokens(user), "user": UserSerializer(user).data})


class LogoutView(APIView):
    def post(self, request):
        token = request.data.get("refresh")
        if token:
            try:
                RefreshToken(token).blacklist()
            except TokenError:
                pass
        return Response(status=status.HTTP_204_NO_CONTENT)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def post(self, request):
        if not settings.ALLOW_STUDENT_REGISTRATION:
            return Response({"detail": "Self registration is disabled. Contact the administrator."},
                            status=status.HTTP_403_FORBIDDEN)
        serializer = StudentRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({**issue_tokens(user), "user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class RegisterOptionsView(APIView):
    """Public lists needed by the sign-up form (branches, years, semesters)."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        from apps.academics.models import AcademicYear, Branch, Semester

        return Response({
            "registration_open": settings.ALLOW_STUDENT_REGISTRATION,
            "branches": [{"id": b.id, "code": b.code, "name": b.name} for b in Branch.objects.filter(is_active=True)],
            "years": [{"id": y.id, "number": y.number, "name": y.name} for y in AcademicYear.objects.filter(is_active=True)],
            "semesters": [{"id": s.id, "year": s.year_id, "number": s.number}
                          for s in Semester.objects.filter(is_active=True, year__is_active=True)],
        })


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


class ChangePasswordView(APIView):
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save()
        return Response({"detail": "Password updated. Please sign in again on other devices."})


class _AccountAdminViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminRole]
    pagination_class = StandardPagination
    role = None

    def get_queryset(self):
        qs = User.objects.filter(role=self.role).select_related(
            "student_profile__branch", "student_profile__academic_year", "student_profile__semester__year",
            "lecturer_profile__department",
        ).order_by("-created_at")
        p = self.request.query_params
        if p.get("q"):
            q = p["q"]
            qs = qs.filter(
                Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q)
                | Q(student_profile__student_id__icontains=q) | Q(lecturer_profile__employee_id__icontains=q)
            )
        if p.get("is_active") in ("true", "false"):
            qs = qs.filter(is_active=p["is_active"] == "true")
        if p.get("branch"):
            qs = qs.filter(Q(student_profile__branch_id=p["branch"]) | Q(lecturer_profile__department_id=p["branch"]))
        if p.get("year"):
            qs = qs.filter(student_profile__academic_year__number=p["year"])
        return qs

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()  # accounts are deactivated, never hard-deleted
        user.is_active = False
        user.save(update_fields=["is_active"])
        return Response(UserSerializer(user).data)


class StudentAdminViewSet(_AccountAdminViewSet):
    role = User.Role.STUDENT
    serializer_class = StudentWriteSerializer


class LecturerAdminViewSet(_AccountAdminViewSet):
    role = User.Role.LECTURER
    serializer_class = LecturerWriteSerializer


class AssignmentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminRole]
    serializer_class = AssignmentSerializer
    pagination_class = None
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = LecturerSubjectAssignment.objects.select_related(
            "lecturer__user", "subject__branch", "subject__semester__year"
        )
        lecturer = self.request.query_params.get("lecturer")
        return qs.filter(lecturer_id=lecturer) if lecturer else qs
