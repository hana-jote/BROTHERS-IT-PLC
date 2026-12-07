from django.utils import timezone
from rest_framework import serializers

from apps.accounts.models import Role, User
from apps.accounts.permissions import organizer_profile_for
from apps.events.models import Event, EventStatus, SavedEvent, TicketType


class TicketTypeSerializer(serializers.ModelSerializer):
    quantity_available = serializers.IntegerField(read_only=True)

    class Meta:
        model = TicketType
        fields = [
            "id",
            "name",
            "price_minor",
            "quantity_total",
            "quantity_reserved",
            "quantity_sold",
            "quantity_available",
            "sale_start",
            "sale_end",
            "max_per_purchase",
        ]
        read_only_fields = ["id", "quantity_reserved", "quantity_sold", "quantity_available"]

    def validate(self, attrs: dict) -> dict:
        instance: TicketType | None = self.instance
        sale_start = attrs.get("sale_start", instance.sale_start if instance else None)
        sale_end = attrs.get("sale_end", instance.sale_end if instance else None)
        if sale_start and sale_end and sale_end <= sale_start:
            raise serializers.ValidationError({"sale_end": "Sale end must be after sale start."})

        if instance is not None and "quantity_total" in attrs:
            committed = instance.quantity_reserved + instance.quantity_sold
            if attrs["quantity_total"] < committed:
                raise serializers.ValidationError(
                    {"quantity_total": f"Cannot be lower than the {committed} tickets already reserved or sold."}
                )
        return attrs


class EventSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source="organizer.organization_name", read_only=True)
    min_price_minor = serializers.IntegerField(read_only=True, allow_null=True)
    tickets_available = serializers.IntegerField(read_only=True)

    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "description",
            "category",
            "venue",
            "starts_at",
            "ends_at",
            "image_url",
            "status",
            "organizer_name",
            "min_price_minor",
            "tickets_available",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "status", "organizer_name", "min_price_minor", "tickets_available", "created_at", "updated_at"]

    def validate(self, attrs: dict) -> dict:
        instance: Event | None = self.instance
        starts_at = attrs.get("starts_at", instance.starts_at if instance else None)
        ends_at = attrs.get("ends_at", instance.ends_at if instance else None)
        if starts_at and ends_at and ends_at <= starts_at:
            raise serializers.ValidationError({"ends_at": "End time must be after the start time."})
        if instance is not None and instance.status == EventStatus.CANCELLED:
            raise serializers.ValidationError("Cancelled events cannot be edited.")
        return attrs


class StaffSerializer(serializers.ModelSerializer):
    assigned_event_ids = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "role", "is_active", "assigned_event_ids"]
        read_only_fields = ["id", "email", "role"]

    def get_assigned_event_ids(self, obj: User) -> list[int]:
        return list(obj.event_assignments.values_list("event_id", flat=True))


class StaffCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=10, trim_whitespace=False)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    role = serializers.ChoiceField(choices=[Role.POS, Role.SCANNER])
    event_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), allow_empty=True, default=list)

    def validate_email(self, value: str) -> str:
        normalized = value.lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_event_ids(self, value: list[int]) -> list[int]:
        return sorted(set(value))


def event_ids_owned_by(profile, event_ids: list[int]) -> list[Event]:
    events = list(Event.objects.filter(id__in=event_ids, organizer=profile))
    if len(events) != len(event_ids):
        raise serializers.ValidationError({"event_ids": "Every event must belong to your organization."})
    return events


def ensure_event_editable(event: Event, actor: User) -> None:
    if actor.role == Role.ADMIN:
        return
    profile = organizer_profile_for(actor)
    if profile is None or event.organizer_id != profile.id:
        raise serializers.ValidationError("You do not manage this event.")


def ensure_future_sale_window(ticket_type: TicketType) -> None:
    if ticket_type.sale_end <= timezone.now():
        raise serializers.ValidationError("Ticket sales for this type have ended.")


class SavedEventSerializer(serializers.ModelSerializer):
    event_id = serializers.IntegerField(source="event.id", read_only=True)
    title = serializers.CharField(source="event.title", read_only=True)
    venue = serializers.CharField(source="event.venue", read_only=True)
    category = serializers.CharField(source="event.category", read_only=True)
    starts_at = serializers.DateTimeField(source="event.starts_at", read_only=True)
    status = serializers.CharField(source="event.status", read_only=True)
    saved_at = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = SavedEvent
        fields = ["event_id", "title", "venue", "category", "starts_at", "status", "saved_at"]


class SavedEventCreateSerializer(serializers.Serializer):
    event_id = serializers.IntegerField(min_value=1)
