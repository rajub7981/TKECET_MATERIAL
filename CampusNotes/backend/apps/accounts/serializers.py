from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from apps.academics.models import AcademicYear, Branch, Semester, Subject

from .models import LecturerProfile, LecturerSubjectAssignment, StudentProfile, User


class StudentProfileSerializer(serializers.ModelSerializer):
    branch_code = serializers.CharField(source="branch.code", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    year_number = serializers.IntegerField(source="academic_year.number", read_only=True)
    year_name = serializers.CharField(source="academic_year.name", read_only=True)
    semester_number = serializers.IntegerField(source="semester.number", read_only=True)
    overall_semester = serializers.IntegerField(source="semester.overall_number", read_only=True)

    class Meta:
        model = StudentProfile
        fields = [
            "student_id", "branch", "branch_code", "branch_name", "academic_year", "year_number", "year_name",
            "semester", "semester_number", "overall_semester",
        ]


class LecturerProfileSerializer(serializers.ModelSerializer):
    department_code = serializers.CharField(source="department.code", read_only=True, default=None)
    department_name = serializers.CharField(source="department.name", read_only=True, default=None)

    class Meta:
        model = LecturerProfile
        fields = ["id", "employee_id", "department", "department_code", "department_name", "designation"]


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    student = StudentProfileSerializer(source="student_profile", read_only=True)
    lecturer = LecturerProfileSerializer(source="lecturer_profile", read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name", "full_name", "role", "phone", "is_active",
            "date_joined", "last_login", "student", "lecturer",
        ]
        read_only_fields = fields


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["first_name", "last_name", "phone"]


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError({"current_password": "Current password is incorrect."})
        try:
            password_validation.validate_password(attrs["new_password"], user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"new_password": list(exc.messages)})
        return attrs


def _validate_pw(password, user=None):
    try:
        password_validation.validate_password(password, user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError(list(exc.messages))
    return password


class _AccountBase(serializers.Serializer):
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True, required=False, style={"input_type": "password"})

    def _check_email(self, value):
        value = value.strip().lower()
        qs = User.objects.filter(email__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    validate_email = _check_email

    def validate_password(self, value):
        return _validate_pw(value)

    def to_representation(self, instance):
        return UserSerializer(instance).data


class StudentWriteSerializer(_AccountBase):
    student_id = serializers.CharField(max_length=30)
    branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.filter(is_active=True))
    academic_year = serializers.PrimaryKeyRelatedField(queryset=AcademicYear.objects.all())
    semester = serializers.PrimaryKeyRelatedField(queryset=Semester.objects.select_related("year"))
    is_active = serializers.BooleanField(required=False, default=True)

    def validate_student_id(self, value):
        value = value.strip().upper()
        qs = StudentProfile.objects.filter(student_id=value)
        if self.instance:
            qs = qs.exclude(user=self.instance)
        if qs.exists() or User.objects.filter(username__iexact=value).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError("This Student ID / Hall Ticket is already registered.")
        return value

    def validate(self, attrs):
        year = attrs.get("academic_year") or getattr(getattr(self.instance, "student_profile", None), "academic_year", None)
        sem = attrs.get("semester") or getattr(getattr(self.instance, "student_profile", None), "semester", None)
        if year and sem and sem.year_id != year.id:
            raise serializers.ValidationError({"semester": "Selected semester does not belong to the selected year."})
        if not self.instance and not attrs.get("password"):
            raise serializers.ValidationError({"password": "Password is required."})
        return attrs

    @transaction.atomic
    def create(self, validated):
        user = User(
            username=validated["student_id"], email=validated["email"], first_name=validated["first_name"],
            last_name=validated.get("last_name", ""), phone=validated.get("phone", ""), role=User.Role.STUDENT,
            is_active=validated.get("is_active", True),
        )
        user.set_password(validated["password"])
        user.save()
        StudentProfile.objects.create(
            user=user, student_id=validated["student_id"], branch=validated["branch"],
            academic_year=validated["academic_year"], semester=validated["semester"],
        )
        return user

    @transaction.atomic
    def update(self, instance, validated):
        for field in ("email", "first_name", "last_name", "phone", "is_active"):
            if field in validated:
                setattr(instance, field, validated[field])
        if "student_id" in validated:
            instance.username = validated["student_id"]
        if validated.get("password"):
            instance.set_password(validated["password"])
        instance.save()
        profile = instance.student_profile
        for field in ("student_id", "branch", "academic_year", "semester"):
            if field in validated:
                setattr(profile, field, validated[field])
        profile.save()
        return instance


class StudentRegisterSerializer(StudentWriteSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        attrs["is_active"] = True
        return super().validate(attrs)


class LecturerWriteSerializer(_AccountBase):
    employee_id = serializers.CharField(max_length=30)
    department = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(), required=False, allow_null=True)
    designation = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    is_active = serializers.BooleanField(required=False, default=True)

    def validate_employee_id(self, value):
        value = value.strip().upper()
        qs = LecturerProfile.objects.filter(employee_id=value)
        if self.instance:
            qs = qs.exclude(user=self.instance)
        if qs.exists() or User.objects.filter(username__iexact=value).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError("This Employee ID is already registered.")
        return value

    def validate(self, attrs):
        if not self.instance and not attrs.get("password"):
            raise serializers.ValidationError({"password": "Password is required."})
        return attrs

    @transaction.atomic
    def create(self, validated):
        user = User(
            username=validated["employee_id"], email=validated["email"], first_name=validated["first_name"],
            last_name=validated.get("last_name", ""), phone=validated.get("phone", ""), role=User.Role.LECTURER,
            is_active=validated.get("is_active", True),
        )
        user.set_password(validated["password"])
        user.save()
        LecturerProfile.objects.create(
            user=user, employee_id=validated["employee_id"], department=validated.get("department"),
            designation=validated.get("designation", ""),
        )
        return user

    @transaction.atomic
    def update(self, instance, validated):
        for field in ("email", "first_name", "last_name", "phone", "is_active"):
            if field in validated:
                setattr(instance, field, validated[field])
        if "employee_id" in validated:
            instance.username = validated["employee_id"]
        if validated.get("password"):
            instance.set_password(validated["password"])
        instance.save()
        profile = instance.lecturer_profile
        for field in ("employee_id", "department", "designation"):
            if field in validated:
                setattr(profile, field, validated[field])
        profile.save()
        return instance


class AssignmentSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_code = serializers.CharField(source="subject.code", read_only=True)
    branch_code = serializers.CharField(source="subject.branch.code", read_only=True)
    year_number = serializers.IntegerField(source="subject.semester.year.number", read_only=True)
    semester_number = serializers.IntegerField(source="subject.semester.number", read_only=True)
    lecturer_name = serializers.CharField(source="lecturer.user.full_name", read_only=True)

    class Meta:
        model = LecturerSubjectAssignment
        fields = [
            "id", "lecturer", "lecturer_name", "subject", "subject_name", "subject_code", "branch_code",
            "year_number", "semester_number",
        ]
        validators = []

    def validate(self, attrs):
        if LecturerSubjectAssignment.objects.filter(lecturer=attrs["lecturer"], subject=attrs["subject"]).exists():
            raise serializers.ValidationError("This subject is already assigned to the lecturer.")
        return attrs
