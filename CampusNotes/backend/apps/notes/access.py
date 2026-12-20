from apps.academics.views import assigned_subject_ids

from .models import NotePDF


def notes_for_user(user):
    """Notes this user may see. Students: all published. Lecturers: published, assigned subjects. Admin: all."""
    qs = NotePDF.objects.select_related("branch", "academic_year", "semester__year", "subject", "unit", "uploaded_by")
    role = getattr(user, "role", None)
    if role == "admin":
        return qs
    qs = qs.filter(is_published=True, subject__is_active=True, branch__is_active=True, unit__is_active=True)
    if role == "lecturer":
        return qs.filter(subject_id__in=assigned_subject_ids(user))
    if role == "student":
        return qs
    return qs.none()


def bookmarked_ids(user):
    if getattr(user, "role", None) != "student":
        return set()
    from apps.bookmarks.models import Bookmark

    return set(Bookmark.objects.filter(user=user).values_list("note_id", flat=True))
