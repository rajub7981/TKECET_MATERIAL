from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import StandardPagination
from apps.common.permissions import IsAdminRole

from .models import Notification, NotificationRead
from .serializers import NotificationSerializer
from .services import notifications_for_user


class MyNotificationsView(APIView):
    def get(self, request):
        qs = notifications_for_user(request.user)[:100]
        return Response(NotificationSerializer(qs, many=True).data)


class UnreadCountView(APIView):
    def get(self, request):
        return Response({"unread": notifications_for_user(request.user).filter(is_read=False).count()})


class MarkReadView(APIView):
    def post(self, request, pk):
        notification = get_object_or_404(notifications_for_user(request.user), pk=pk)
        NotificationRead.objects.get_or_create(user=request.user, notification=notification)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MarkAllReadView(APIView):
    def post(self, request):
        for n in notifications_for_user(request.user).filter(is_read=False):
            NotificationRead.objects.get_or_create(user=request.user, notification=n)
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationAdminViewSet(viewsets.ModelViewSet):
    """Admin announcement management."""

    permission_classes = [IsAdminRole]
    serializer_class = NotificationSerializer
    pagination_class = StandardPagination
    queryset = Notification.objects.select_related("branch", "subject")

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
