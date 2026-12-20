from django.db.models import Exists, OuterRef, Q

from .models import Notification, NotificationRead


def notifications_for_user(user):
    """Active notifications addressed to this user, annotated with is_read."""
    qs = Notification.objects.filter(is_active=True).select_related("branch", "subject")
    if user.role == "student":
        profile = getattr(user, "student_profile", None)
        qs = qs.filter(Q(branch__isnull=True) | Q(branch_id=getattr(profile, "branch_id", None)))
    elif user.role == "lecturer":
        profile = getattr(user, "lecturer_profile", None)
        branch_ids = set(profile.assignments.values_list("subject__branch_id", flat=True)) if profile else set()
        if profile and profile.department_id:
            branch_ids.add(profile.department_id)
        qs = qs.filter(Q(branch__isnull=True) | Q(branch_id__in=branch_ids))
    return qs.annotate(
        is_read=Exists(NotificationRead.objects.filter(user=user, notification=OuterRef("pk")))
    )


def notify_new_note(note, user):
    Notification.objects.create(
        title=f"New notes: {note.subject.name} - Unit {note.unit.number}",
        message=f"{note.title} has been uploaded for {note.branch.code} Year {note.academic_year.number} "
                f"Semester {note.semester.number}.",
        kind=Notification.Kind.NOTES,
        branch=note.branch,
        subject=note.subject,
        note=note,
        created_by=user,
    )
