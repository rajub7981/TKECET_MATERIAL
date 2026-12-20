from rest_framework import serializers

from .models import AcademicYear, Branch, Semester, Subject, Unit


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = ["id", "code", "name", "description", "display_order", "is_active"]

    def validate_code(self, value):
        value = value.strip().upper()
        qs = Branch.objects.filter(code=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A branch with this code already exists.")
        return value


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = ["id", "number", "name", "is_active"]


class SemesterSerializer(serializers.ModelSerializer):
    year_number = serializers.IntegerField(source="year.number", read_only=True)
    year_name = serializers.CharField(source="year.name", read_only=True)
    overall_number = serializers.IntegerField(read_only=True)
    label = serializers.SerializerMethodField()

    class Meta:
        model = Semester
        fields = ["id", "year", "year_number", "year_name", "number", "overall_number", "label", "is_active"]

    def get_label(self, obj):
        return f"Semester {obj.number}"

    def validate_number(self, value):
        if value not in (1, 2):
            raise serializers.ValidationError("Semester number must be 1 or 2.")
        return value


class SubjectSerializer(serializers.ModelSerializer):
    branch_code = serializers.CharField(source="branch.code", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    year = serializers.IntegerField(source="semester.year_id", read_only=True)
    year_number = serializers.IntegerField(source="semester.year.number", read_only=True)
    semester_number = serializers.IntegerField(source="semester.number", read_only=True)
    overall_semester = serializers.IntegerField(source="semester.overall_number", read_only=True)
    units_count = serializers.IntegerField(read_only=True, default=0)
    pdf_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Subject
        fields = [
            "id", "code", "name", "branch", "branch_code", "branch_name", "semester", "year", "year_number",
            "semester_number", "overall_semester", "credits", "description", "keywords", "is_active",
            "units_count", "pdf_count",
        ]

    def validate(self, attrs):
        branch = attrs.get("branch", getattr(self.instance, "branch", None))
        semester = attrs.get("semester", getattr(self.instance, "semester", None))
        code = (attrs.get("code") or getattr(self.instance, "code", "")).strip().upper()
        qs = Subject.objects.filter(branch=branch, semester=semester, code=code)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError({"code": "This subject code already exists for the branch and semester."})
        return attrs


class UnitSerializer(serializers.ModelSerializer):
    pdf_count = serializers.IntegerField(read_only=True, default=0)
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_code = serializers.CharField(source="subject.code", read_only=True)

    class Meta:
        model = Unit
        fields = [
            "id", "subject", "subject_name", "subject_code", "number", "title", "description", "is_active",
            "pdf_count",
        ]

    def validate(self, attrs):
        subject = attrs.get("subject", getattr(self.instance, "subject", None))
        number = attrs.get("number", getattr(self.instance, "number", None))
        qs = Unit.objects.filter(subject=subject, number=number)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError({"number": "This subject already has a unit with that number."})
        return attrs
