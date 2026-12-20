from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    is_read = serializers.BooleanField(read_only=True, default=False)
    branch_code = serializers.CharField(source="branch.code", read_only=True, default=None)
    subject_name = serializers.CharField(source="subject.name", read_only=True, default=None)

    class Meta:
        model = Notification
        fields = ["id", "title", "message", "kind", "branch", "branch_code", "subject", "subject_name", "note",
                  "is_active", "is_read", "created_at"]
        read_only_fields = ["note"]
