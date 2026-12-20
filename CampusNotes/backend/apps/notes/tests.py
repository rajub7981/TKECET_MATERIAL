from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from apps.academics.management.commands.seed_curriculum import simple_pdf
from apps.academics.models import AcademicYear, Branch, Semester, Subject, Unit
from apps.accounts.models import User

PW = "Str0ng!Pass#99"


def pdf(name="a.pdf", text="Python basics"):
    return SimpleUploadedFile(name, simple_pdf(text, [text, name]), content_type="application/pdf")


class FlowTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_curriculum")
        call_command("create_demo_users", password=PW)

    def login(self, ident, portal=None):
        r = self.client.post("/api/auth/login/", {"identifier": ident, "password": PW, "portal": portal or ""}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + r.data["access"])
        return r.data

    def unit(self):
        return Unit.objects.filter(subject__code="CS201", number=1).first()

    def test_login_variants_and_portal(self):
        for ident in ("STU2024001", "student@campusnotes.local", "stu2024001"):
            self.assertEqual(self.client.post("/api/auth/login/", {"identifier": ident, "password": PW}, format="json").status_code, 200)
        bad = self.client.post("/api/auth/login/", {"identifier": "STU2024001", "password": PW, "portal": "admin"}, format="json")
        self.assertEqual(bad.status_code, 401)
        self.assertEqual(self.client.post("/api/auth/login/", {"identifier": "admin", "password": "x"}, format="json").status_code, 401)

    def test_admin_upload_student_download_and_rbac(self):
        self.login("admin", "admin")
        unit = self.unit()
        r = self.client.post("/api/notes/", {"unit": unit.id, "title": "T1", "description": "d", "file": pdf()}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        nid = r.data["id"]
        # validation
        bad = self.client.post("/api/notes/", {"unit": unit.id, "title": "T2", "file": SimpleUploadedFile("x.pdf", b"not a pdf")}, format="multipart")
        self.assertEqual(bad.status_code, 400)
        txt = self.client.post("/api/notes/", {"unit": unit.id, "title": "T3", "file": SimpleUploadedFile("x.txt", b"%PDF-1.4")}, format="multipart")
        self.assertEqual(txt.status_code, 400)
        dup = self.client.post("/api/notes/", {"unit": unit.id, "title": "T1", "file": pdf("b.pdf", "other")}, format="multipart")
        self.assertEqual(dup.status_code, 400)
        # student browse + download
        self.login("STU2024001", "student")
        s = Subject.objects.get(code="CS201")
        data = self.client.get(f"/api/notes/subject/{s.id}/").data
        self.assertEqual(len(data["units"]), 5)
        self.assertEqual(data["units"][0]["notes"][0]["title"], "T1")
        self.assertEqual(self.client.get(f"/api/notes/{nid}/file/?download=1")["Content-Disposition"].split(";")[0], "attachment")
        self.assertEqual(self.client.get(f"/api/notes/{nid}/file/").status_code, 200)
        self.assertEqual(len(self.client.get("/api/recent/").data), 1)
        self.assertEqual(self.client.post("/api/bookmarks/", {"note": nid}, format="json").status_code, 201)
        self.assertEqual(len(self.client.get("/api/bookmarks/").data), 1)
        # Students may submit a note to any active course, but cannot publish or manage it.
        submitted = self.client.post(
            "/api/notes/", {"unit": unit.id, "title": "Student X", "is_published": "true", "file": pdf("c.pdf", "c")},
            format="multipart",
        )
        self.assertEqual(submitted.status_code, 201, submitted.content)
        self.assertFalse(submitted.data["is_published"])
        self.assertEqual(self.client.delete(f"/api/notes/{nid}/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 403)
        self.assertGreaterEqual(len(self.client.get("/api/notifications/").data), 1)
        # lecturer: read ok, write blocked
        self.login("FAC001", "lecturer")
        self.assertEqual(self.client.get(f"/api/notes/{nid}/file/").status_code, 200)
        self.assertEqual(self.client.delete(f"/api/notes/{nid}/").status_code, 403)
        self.assertEqual(self.client.get("/api/bookmarks/").status_code, 403)
        # unpublished hidden from students
        self.login("admin", "admin")
        self.client.patch(f"/api/notes/{nid}/", {"is_published": False}, format="multipart")
        self.login("STU2024001", "student")
        self.assertEqual(self.client.get(f"/api/notes/{nid}/file/").status_code, 404)

    def test_student_and_lecturer_submissions_are_pending_review_and_course_scoped(self):
        student = self.login("STU2024001", "student")
        student_unit = Unit.objects.filter(
            subject__branch_id=student["user"]["student"]["branch"],
            subject__semester_id=student["user"]["student"]["semester"],
        ).first()
        self.assertIsNotNone(student_unit)
        options = self.client.get("/api/notes/upload-options/")
        self.assertEqual(options.status_code, 200)
        self.assertEqual(
            {x["code"] for x in options.data["branches"]},
            set(Branch.objects.filter(is_active=True).values_list("code", flat=True)),
        )
        self.assertEqual(
            {x["id"] for x in options.data["subjects"]},
            set(Subject.objects.filter(is_active=True).values_list("id", flat=True)),
        )
        submitted = self.client.post(
            "/api/notes/",
            {"unit": student_unit.id, "title": "Student contribution", "is_published": "true", "file": pdf()},
            format="multipart",
        )
        self.assertEqual(submitted.status_code, 201, submitted.content)
        self.assertFalse(submitted.data["is_published"])
        self.assertEqual(self.client.get(f"/api/notes/{submitted.data['id']}/").status_code, 404)
        self.assertEqual(self.client.patch(
            f"/api/notes/{submitted.data['id']}/", {"is_published": True}, format="json"
        ).status_code, 403)

        ece = Branch.objects.get(code="ECE")
        year = AcademicYear.objects.get(number=2)
        semester = Semester.objects.get(year=year, number=1)
        typed = self.client.post(
            "/api/notes/",
            {
                "branch": ece.id, "academic_year": year.id, "semester": semester.id,
                "subject_name": "Applied Student Systems", "unit_title": "Cross-Branch Materials",
                "title": "Typed course contribution", "is_published": "true", "file": pdf("typed.pdf"),
            },
            format="multipart",
        )
        self.assertEqual(typed.status_code, 201, typed.content)
        self.assertFalse(typed.data["is_published"])
        subject = Subject.objects.get(branch=ece, semester=semester, name="Applied Student Systems")
        unit = Unit.objects.get(subject=subject, title="Cross-Branch Materials")
        self.assertFalse(subject.is_active)
        self.assertFalse(unit.is_active)
        self.assertEqual(self.client.get(f"/api/notes/{typed.data['id']}/").status_code, 404)

        self.login("FAC001", "lecturer")
        lecturer = User.objects.get(username="FAC001")
        assigned_ids = lecturer.lecturer_profile.assignments.values_list("subject_id", flat=True)
        lecturer_unit = Unit.objects.filter(subject_id__in=assigned_ids).first()
        self.assertIsNotNone(lecturer_unit)
        lecturer_options = self.client.get("/api/notes/upload-options/")
        self.assertEqual(
            {x["id"] for x in lecturer_options.data["subjects"]},
            set(lecturer.lecturer_profile.assignments.values_list("subject_id", flat=True)),
        )
        lecturer_submission = self.client.post(
            "/api/notes/",
            {
                "branch": lecturer_unit.subject.branch_id,
                "academic_year": lecturer_unit.subject.semester.year_id,
                "semester": lecturer_unit.subject.semester_id,
                "subject_name": lecturer_unit.subject.name,
                "unit_title": "New Lecturer Unit",
                "title": "Lecturer contribution", "is_published": "true", "file": pdf("lec.pdf"),
            },
            format="multipart",
        )
        self.assertEqual(lecturer_submission.status_code, 201, lecturer_submission.content)
        self.assertFalse(lecturer_submission.data["is_published"])
        lecturer_new_unit = Unit.objects.get(subject_id=lecturer_unit.subject_id, title="New Lecturer Unit")
        self.assertFalse(lecturer_new_unit.is_active)

        unassigned_unit = Unit.objects.exclude(subject_id__in=assigned_ids).first()
        self.assertIsNotNone(unassigned_unit)
        unassigned_subject = unassigned_unit.subject
        rejected = self.client.post(
            "/api/notes/",
            {
                "branch": unassigned_subject.branch_id,
                "academic_year": unassigned_subject.semester.year_id,
                "semester": unassigned_subject.semester_id,
                "subject_name": unassigned_subject.name,
                "unit_title": "Outside Assigned Subject",
                "title": "Outside assignment", "file": pdf("outside.pdf"),
            },
            format="multipart",
        )
        self.assertEqual(rejected.status_code, 400)

        self.login("admin", "admin")
        blocked_publish = self.client.patch(
            f"/api/notes/{typed.data['id']}/", {"is_published": True}, format="json"
        )
        self.assertEqual(blocked_publish.status_code, 400)
        activated_subject = self.client.patch(
            f"/api/academics/subjects/{subject.id}/", {"is_active": True}, format="json"
        )
        activated_unit = self.client.patch(
            f"/api/academics/units/{unit.id}/", {"is_active": True}, format="json"
        )
        self.assertTrue(activated_subject.data["is_active"])
        self.assertTrue(activated_unit.data["is_active"])
        approved = self.client.patch(
            f"/api/notes/{typed.data['id']}/", {"is_published": True}, format="json"
        )
        self.assertEqual(approved.status_code, 200, approved.content)
        self.assertTrue(approved.data["is_published"])
        self.login("STU2024001", "student")
        self.assertEqual(self.client.get(f"/api/notes/{typed.data['id']}/").status_code, 200)

    def test_dynamic_navigation(self):
        self.login("STU2024001", "student")
        cse = self.client.get("/api/academics/branches/").data
        cse_id = next(b["id"] for b in cse if b["code"] == "CSE")
        subs = self.client.get(f"/api/academics/subjects/?branch={cse_id}&year=2&semester=1").data
        self.assertEqual({s["code"] for s in subs}, {"CS201", "MA201", "CS202"})
        ov = self.client.get(f"/api/academics/overview/?branch={cse_id}").data
        self.assertEqual(len(ov), 4)
        self.assertEqual(ov[2]["semesters"][0]["overall_number"], 5)

    def test_registration_and_admin_crud(self):
        cse = self.client.get("/api/academics/branches/")  # unauth
        self.assertEqual(cse.status_code, 401)
        self.login("admin", "admin")
        r = self.client.post("/api/academics/branches/", {"code": "aiml", "name": "AI & ML"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["code"], "AIML")
        self.assertEqual(self.client.patch(f"/api/academics/branches/{r.data['id']}/", {"is_active": False}, format="json").status_code, 200)
        self.client.credentials()
        self.assertEqual(self.client.get("/api/academics/branches/").status_code, 401)
