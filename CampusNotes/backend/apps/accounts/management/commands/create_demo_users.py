"""Create demo Admin / Lecturer / Student accounts. Passwords are never hardcoded."""
import os
import secrets

from django.core.management.base import BaseCommand, CommandError

from apps.academics.models import Branch, Semester, Subject
from apps.accounts.models import LecturerProfile, LecturerSubjectAssignment, StudentProfile, User


class Command(BaseCommand):
    help = "Create demo admin, lecturer and student accounts (run seed_curriculum first)."

    def add_arguments(self, parser):
        parser.add_argument("--password", help="Password for all demo accounts (or set DEMO_PASSWORD). "
                                               "A random one is generated and printed if omitted.")

    def handle(self, *args, **opts):
        password = opts["password"] or os.getenv("DEMO_PASSWORD") or secrets.token_urlsafe(10)
        cse = Branch.objects.filter(code="CSE").first()
        sem = Semester.objects.filter(year__number=3, number=1).select_related("year").first()
        if not cse or not sem:
            raise CommandError("Run `python manage.py seed_curriculum` first.")

        def upsert(username, email, first, last, role):
            user, _ = User.objects.get_or_create(username=username, defaults={
                "email": email, "first_name": first, "last_name": last, "role": role})
            user.set_password(password)
            user.is_active = True
            user.save()
            return user

        admin = upsert("admin", "admin@campusnotes.local", "Campus", "Admin", "admin")
        admin.is_superuser = True
        admin.save()
        lec = upsert("FAC001", "lecturer@campusnotes.local", "Rahul", "Verma", "lecturer")
        profile, _ = LecturerProfile.objects.get_or_create(user=lec, defaults={
            "employee_id": "FAC001", "department": cse, "designation": "Assistant Professor"})
        for subject in Subject.objects.filter(branch=cse, semester__year__number__in=[2, 3], semester__number=1):
            LecturerSubjectAssignment.objects.get_or_create(lecturer=profile, subject=subject)
        stu = upsert("STU2024001", "student@campusnotes.local", "Ananya", "Sharma", "student")
        StudentProfile.objects.get_or_create(user=stu, defaults={
            "student_id": "STU2024001", "branch": cse, "academic_year": sem.year, "semester": sem})

        self.stdout.write(self.style.SUCCESS("Demo accounts ready:"))
        self.stdout.write(f"  Admin    : admin       (portal /admin/login)\n  Lecturer : FAC001\n"
                          f"  Student  : STU2024001\n  Password : {password}")
