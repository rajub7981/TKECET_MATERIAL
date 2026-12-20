from django.db import models


class TimeStamped(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Branch(TimeStamped):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["display_order", "code"]
        verbose_name_plural = "branches"

    def save(self, *args, **kwargs):
        self.code = (self.code or "").strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} - {self.name}"


class AcademicYear(TimeStamped):
    number = models.PositiveSmallIntegerField(unique=True)  # 1..4
    name = models.CharField(max_length=40)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["number"]

    def __str__(self):
        return self.name


class Semester(TimeStamped):
    year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE, related_name="semesters")
    number = models.PositiveSmallIntegerField()  # 1 or 2 within the year
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["year__number", "number"]
        constraints = [models.UniqueConstraint(fields=["year", "number"], name="uniq_semester_per_year")]

    @property
    def overall_number(self):
        """Design shows SEM 1..8 across the degree; we store 1/2 within each year."""
        return (self.year.number - 1) * 2 + self.number

    def __str__(self):
        return f"{self.year.name} - Semester {self.number}"


class Subject(TimeStamped):
    code = models.CharField(max_length=30)
    name = models.CharField(max_length=200)
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name="subjects")
    semester = models.ForeignKey(Semester, on_delete=models.CASCADE, related_name="subjects")
    credits = models.PositiveSmallIntegerField(default=3)
    description = models.TextField(blank=True)
    keywords = models.CharField(max_length=300, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["branch", "semester", "code"], name="uniq_subject_code_per_sem_branch")
        ]
        indexes = [models.Index(fields=["branch", "semester"]), models.Index(fields=["name"])]

    def save(self, *args, **kwargs):
        self.code = (self.code or "").strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} - {self.name}"


class Unit(TimeStamped):
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="units")
    number = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["subject_id", "number"]
        constraints = [models.UniqueConstraint(fields=["subject", "number"], name="uniq_unit_number_per_subject")]

    def __str__(self):
        return f"{self.subject.code} Unit {self.number}: {self.title}"
