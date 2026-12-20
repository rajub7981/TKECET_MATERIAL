"""Seed branches, years, semesters and a sample curriculum. Safe to re-run (idempotent)."""
import hashlib
import textwrap

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.academics.models import AcademicYear, Branch, Semester, Subject, Unit

BRANCHES = [
    ("CSE", "Computer Science and Engineering"), ("ECE", "Electronics and Communication Engineering"),
    ("CSD", "Computer Science and Design"), ("CSM", "Computer Science and Machine Learning"),
    ("IT", "Information Technology"), ("EEE", "Electrical and Electronics Engineering"),
    ("MECH", "Mechanical Engineering"), ("CIVIL", "Civil Engineering"),
]
YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"]

# (year, sem, code, name, [unit titles]) - sample data only; admins manage the real curriculum.
CSE_SAMPLE = [
    (1, 1, "MA101", "Engineering Mathematics I", ["Matrices", "Differential Calculus", "Integral Calculus",
                                                  "Sequences and Series", "Vector Calculus"]),
    (1, 1, "PH101", "Engineering Physics", ["Wave Optics", "Quantum Mechanics", "Lasers and Fiber Optics",
                                            "Semiconductors", "Magnetic Materials"]),
    (2, 1, "CS201", "Python Programming", ["Introduction to Python", "Data Types and Control Statements",
                                           "Functions and Modules", "Python Data Structures",
                                           "Object-Oriented Programming"]),
    (2, 1, "MA201", "Mathematics III", ["Fourier Series", "Partial Differential Equations", "Laplace Transforms",
                                        "Probability", "Statistics"]),
    (2, 1, "CS202", "Database Management Systems", ["Introduction to DBMS", "Relational Model and SQL",
                                                     "Normalization", "Transactions", "Indexing and Storage"]),
    (2, 2, "CS251", "Data Structures", ["Arrays and Linked Lists", "Stacks and Queues", "Trees", "Graphs",
                                        "Sorting and Searching"]),
    (3, 1, "CS301", "Operating Systems", ["OS Introduction", "Process Management", "Memory Management",
                                          "File Systems", "Deadlocks"]),
    (3, 1, "CS302", "Computer Networks", ["Network Models", "Data Link Layer", "Network Layer", "Transport Layer",
                                          "Application Layer"]),
    (3, 1, "CS303", "Software Engineering", ["SDLC Models", "Requirements", "Design", "Testing", "Maintenance"]),
    (4, 1, "CS401", "Machine Learning", ["Introduction", "Regression", "Classification", "Clustering",
                                         "Neural Networks"]),
]
COMMON_Y1 = [("MA101", "Engineering Mathematics I"), ("PH101", "Engineering Physics")]


def simple_pdf(title, lines):
    """Tiny valid one-page text PDF (no external libs) used for demo notes."""
    body = ["BT /F1 16 Tf 50 780 Td (" + _esc(title) + ") Tj ET"]
    y = 750
    for line in lines:
        for part in textwrap.wrap(line, 90) or [""]:
            body.append(f"BT /F1 11 Tf 50 {y} Td ({_esc(part)}) Tj ET")
            y -= 16
    stream = "\n".join(body).encode("latin-1", "replace")
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R "
        b"/Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out))
        out += f"{i} 0 obj\n".encode() + obj + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return bytes(out)


def _esc(text):
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class Command(BaseCommand):
    help = "Create branches, years, semesters and a sample CSE curriculum (optionally with sample PDFs)."

    def add_arguments(self, parser):
        parser.add_argument("--with-sample-pdfs", action="store_true", help="Also upload demo PDFs (needs an admin user).")

    @transaction.atomic
    def handle(self, *args, **opts):
        for order, (code, name) in enumerate(BRANCHES):
            Branch.objects.get_or_create(code=code, defaults={"name": name, "display_order": order})
        for number, name in enumerate(YEARS, 1):
            year, _ = AcademicYear.objects.get_or_create(number=number, defaults={"name": name})
            for sem in (1, 2):
                Semester.objects.get_or_create(year=year, number=sem)

        cse = Branch.objects.get(code="CSE")
        created = 0
        for y, s, code, name, units in CSE_SAMPLE:
            sem = Semester.objects.get(year__number=y, number=s)
            subj, new = Subject.objects.get_or_create(branch=cse, semester=sem, code=code, defaults={"name": name})
            created += new
            for n, title in enumerate(units, 1):
                Unit.objects.get_or_create(subject=subj, number=n, defaults={"title": title})
        # Common first-year subjects for every other branch
        sem11 = Semester.objects.get(year__number=1, number=1)
        for branch in Branch.objects.exclude(code="CSE"):
            for code, name in COMMON_Y1:
                subj, _ = Subject.objects.get_or_create(branch=branch, semester=sem11, code=code, defaults={"name": name})
                src = Subject.objects.get(branch=cse, semester=sem11, code=code)
                for u in src.units.all():
                    Unit.objects.get_or_create(subject=subj, number=u.number, defaults={"title": u.title})
        self.stdout.write(self.style.SUCCESS(f"Curriculum ready ({created} new CSE subjects)."))
        if opts["with_sample_pdfs"]:
            self._sample_pdfs()

    def _sample_pdfs(self):
        from apps.accounts.models import User
        from apps.notes.models import NotePDF

        admin = User.objects.filter(role="admin").first()
        if not admin:
            self.stderr.write("Create the demo users first (create_demo_users), then re-run with --with-sample-pdfs.")
            return
        count = 0
        for subj in Subject.objects.filter(branch__code="CSE", semester__year__number__in=[2, 3]):
            for unit in subj.units.filter(number__lte=2):
                title = f"{subj.name} - Unit {unit.number} Notes"
                if NotePDF.objects.filter(unit=unit, title=title).exists():
                    continue
                lines = [
                    f"Subject: {subj.name} ({subj.code})", f"Unit {unit.number}: {unit.title}", "",
                    f"This is sample study material for {unit.title}.",
                    f"{unit.title} is a core topic of {subj.name}. Key ideas include definitions, worked examples "
                    f"and revision questions that students should practise before the examination.",
                    "Definition: A concept is a precise statement of an idea used throughout the subject.",
                    "Example: Work through at least three solved problems from the textbook for this unit.",
                ]
                data = simple_pdf(f"{subj.name}: {unit.title}", lines)
                note = NotePDF(title=title, description=f"Sample notes for {unit.title}.", unit=unit,
                               uploaded_by=admin, original_filename=f"{subj.code}_unit{unit.number}.pdf",
                               file_size=len(data), page_count=1, checksum=hashlib.sha256(data).hexdigest())
                note.file.save("sample.pdf", ContentFile(data), save=False)
                note.save()
                try:
                    from apps.ai_assistant.services import index_note

                    index_note(note)
                except Exception as exc:  # noqa: BLE001
                    self.stderr.write(f"index failed: {exc}")
                count += 1
        self.stdout.write(self.style.SUCCESS(f"{count} sample PDFs added."))
