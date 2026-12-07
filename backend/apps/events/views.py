from django.db import transaction
from django.db.models import Min, Q, Sum, F, IntegerField, Value
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django_filters import rest_framework as filters
from rest_framework import generics, mixins, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Role, User
from apps.accounts.permissions import IsApprovedOrganizer, IsOrganizerOrAdmin, organizer_profile_for
from apps.common.exceptions import ConflictError
from apps.events.models import Event, EventCategory, EventStaffAssignment, EventStatus, TicketType
from apps.events.serializers import (
    EventSerializer,
    StaffCreateSerializer,
    StaffSerializer,
    TicketTypeSerializer,
    ensure_event_editable,
    event_ids_owned_by,
)


class EventFilter(filters.FilterSet):
    category = filters.ChoiceFilter(choices=EventCategory.choices)
    starts_after = filters.IsoDateTimeFilter(field_name="starts_at", lookup_expr="gte")
    starts_before = filters.IsoDateTimeFilter(field_name="starts_at", lookup_expr="lte")

    class Meta:
        model = Event
        fields = ["category", "status"]


def annotate_ticket_summary(queryset):
    remaining = F("ticket_types__quantity_total") - F("ticket_types__quantity_reserved") - F("ticket_types__quantity_sold")
    return queryset.annotate(
        min_price_minor=Min("ticket_types__price_minor"),
        tickets_available=Coalesce(Sum(remaining, output_field=IntegerField()), Value(0)),
    )


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    filterset_class = EventFilter
    search_fields = ["title"]
    ordering_fields = ["starts_at", "title", "created_at"]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [AllowAny()]
        if self.action == "create":
            return [IsApprovedOrganizer()]
        return [IsOrganizerOrAdmin()]

    def get_queryset(self):
        queryset = annotate_ticket_summary(Event.objects.select_related("organizer"))
        user = self.request.user
        if self.action == "list":
            if self.request.query_params.get("scope") == "mine" and user.is_authenticated:
                return queryset.filter(organizer=organizer_profile_for(user)) if user.role != Role.ADMIN else queryset
            return queryset.filter(status=EventStatus.PUBLISHED)
        if self.action == "retrieve":
            visible = Q(status__in=[EventStatus.PUBLISHED, EventStatus.CANCELLED])
            if user.is_authenticated and user.role == Role.ADMIN:
                return queryset
            if user.is_authenticated and organizer_profile_for(user):
                visible |= Q(organizer=organizer_profile_for(user))
            return queryset.filter(visible)
        if user.role == Role.ADMIN:
            return queryset
        return queryset.filter(organizer=organizer_profile_for(user))

    def perform_create(self, serializer) -> None:
        serializer.save(organizer=organizer_profile_for(self.request.user))

    def perform_update(self, serializer) -> None:
        ensure_event_editable(serializer.instance, self.request.user)
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        return Response({"detail": "Events are cancelled, not deleted."}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    def get_object(self):
        obj = super().get_object()
        if self.action != "retrieve":
            ensure_event_editable(obj, self.request.user)
        return obj


class EventTransitionView(APIView):
    permission_classes = [IsOrganizerOrAdmin]

    def post(self, request: Request, pk: int) -> Response:
        with transaction.atomic():
            event = get_object_or_404(Event.objects.select_for_update(), pk=pk)
            ensure_event_editable(event, request.user)
            self.transition(event)
            event.save(update_fields=["status", "updated_at"])
        return Response(EventSerializer(annotate_ticket_summary(Event.objects.filter(pk=event.pk)).get()).data)

    def transition(self, event: Event) -> None:
        raise NotImplementedError


class PublishEventView(EventTransitionView):
    def transition(self, event: Event) -> None:
        if event.status != EventStatus.DRAFT:
            raise ConflictError("Only draft events can be published.")
        if event.ticket_types.count() == 0:
            raise ConflictError("Add at least one ticket type before publishing.")
        if event.ends_at <= timezone.now():
            raise ConflictError("Events that have already ended cannot be published.")
        event.status = EventStatus.PUBLISHED


class CancelEventView(EventTransitionView):
    def transition(self, event: Event) -> None:
        if event.status == EventStatus.CANCELLED:
            raise ConflictError("This event is already cancelled.")
        event.status = EventStatus.CANCELLED


class TicketTypeListCreateView(generics.ListCreateAPIView):
    serializer_class = TicketTypeSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsOrganizerOrAdmin()]

    def get_event(self) -> Event:
        event = get_object_or_404(Event, pk=self.kwargs["pk"])
        is_public = event.status in {EventStatus.PUBLISHED, EventStatus.CANCELLED}
        user = self.request.user
        if self.request.method == "GET" and (is_public or self._manages(event, user)):
            return event
        if self.request.method != "GET":
            ensure_event_editable(event, user)
            return event
        raise PermissionDenied("This event is not published.")

    def _manages(self, event: Event, user: User) -> bool:
        if not user.is_authenticated:
            return False
        if user.role == Role.ADMIN:
            return True
        profile = organizer_profile_for(user)
        return profile is not None and event.organizer_id == profile.id

    def get_queryset(self):
        return TicketType.objects.filter(event=self.get_event()).order_by("price_minor", "id")

    def perform_create(self, serializer) -> None:
        serializer.save(event=self.get_event())


class TicketTypeDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = TicketTypeSerializer
    permission_classes = [IsOrganizerOrAdmin]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        queryset = TicketType.objects.select_related("event")
        user = self.request.user
        if user.role == Role.ADMIN:
            return queryset
        return queryset.filter(event__organizer=organizer_profile_for(user))

    def perform_update(self, serializer) -> None:
        ensure_event_editable(serializer.instance.event, self.request.user)
        serializer.save()


class StaffListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsApprovedOrganizer]

    def get_serializer_class(self):
        return StaffCreateSerializer if self.request.method == "POST" else StaffSerializer

    def get_queryset(self):
        profile = organizer_profile_for(self.request.user)
        return User.objects.filter(organizer=profile, role__in=[Role.POS, Role.SCANNER]).order_by("email")

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = StaffCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        profile = organizer_profile_for(request.user)
        events = event_ids_owned_by(profile, data["event_ids"]) if data["event_ids"] else []
        with transaction.atomic():
            user = User.objects.create_user(
                email=data["email"],
                password=data["password"],
                first_name=data["first_name"],
                last_name=data["last_name"],
                role=data["role"],
                organizer=profile,
            )
            EventStaffAssignment.objects.bulk_create(
                [EventStaffAssignment(event=event, user=user) for event in events]
            )
        return Response(StaffSerializer(user).data, status=status.HTTP_201_CREATED)


class StaffDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = StaffSerializer
    permission_classes = [IsApprovedOrganizer]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        profile = organizer_profile_for(self.request.user)
        return User.objects.filter(organizer=profile, role__in=[Role.POS, Role.SCANNER])

    def update(self, request: Request, *args, **kwargs) -> Response:
        user = self.get_object()
        profile = organizer_profile_for(request.user)
        with transaction.atomic():
            if "is_active" in request.data:
                user.is_active = bool(request.data["is_active"])
                user.save(update_fields=["is_active"])
            if "event_ids" in request.data:
                event_ids = request.data.get("event_ids") or []
                if not isinstance(event_ids, list) or not all(isinstance(i, int) for i in event_ids):
                    raise ConflictError("event_ids must be a list of integers.")
                events = event_ids_owned_by(profile, sorted(set(event_ids))) if event_ids else []
                EventStaffAssignment.objects.filter(user=user).delete()
                EventStaffAssignment.objects.bulk_create(
                    [EventStaffAssignment(event=event, user=user) for event in events]
                )
        return Response(StaffSerializer(user).data)
