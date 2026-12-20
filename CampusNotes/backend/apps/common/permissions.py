from rest_framework.permissions import SAFE_METHODS, BasePermission


def _role(request):
    user = request.user
    return getattr(user, "role", None) if user and user.is_authenticated else None


class IsAdminRole(BasePermission):
    message = "Administrator access required."

    def has_permission(self, request, view):
        return _role(request) == "admin"


class IsStudentRole(BasePermission):
    message = "Student access required."

    def has_permission(self, request, view):
        return _role(request) == "student"


class IsLecturerRole(BasePermission):
    message = "Lecturer access required."

    def has_permission(self, request, view):
        return _role(request) == "lecturer"


class IsStudentOrLecturer(BasePermission):
    def has_permission(self, request, view):
        return _role(request) in {"student", "lecturer"}


class IsAdminOrReadOnly(BasePermission):
    """Any signed-in user may read; only Admin may create/update/delete."""

    message = "Only administrators can modify this resource."

    def has_permission(self, request, view):
        role = _role(request)
        if role is None:
            return False
        if request.method in SAFE_METHODS:
            return True
        return role == "admin"


class CanReadAndSubmitNotes(BasePermission):
    """Signed-in users may read; contributors may create and only admins may manage notes."""

    message = "Only administrators can change existing notes."

    def has_permission(self, request, view):
        role = _role(request)
        if role is None:
            return False
        if request.method in SAFE_METHODS:
            return True
        if role == "admin":
            return True
        return request.method == "POST" and role in {"student", "lecturer"}
