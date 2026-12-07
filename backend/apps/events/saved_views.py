from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAttendee
from apps.events.models import Event, EventStatus, SavedEvent
from apps.events.serializers import SavedEventCreateSerializer, SavedEventSerializer


class SavedEventListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAttendee]
    serializer_class = SavedEventSerializer

    def get_queryset(self):
        return SavedEvent.objects.filter(user=self.request.user).select_related("event")

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = SavedEventCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = get_object_or_404(
            Event, pk=serializer.validated_data["event_id"], status=EventStatus.PUBLISHED
        )
        saved, created = SavedEvent.objects.get_or_create(user=request.user, event=event)
        return Response(
            SavedEventSerializer(saved).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class SavedEventDetailView(APIView):
    permission_classes = [IsAttendee]

    def delete(self, request: Request, event_id: int) -> Response:
        saved = get_object_or_404(SavedEvent, user=request.user, event_id=event_id)
        saved.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
