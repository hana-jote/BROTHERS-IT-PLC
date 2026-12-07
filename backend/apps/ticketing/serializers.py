from rest_framework import serializers

from apps.ticketing.models import Booking, BookingItem, ElectronicTicket, Payment, TicketCheckIn


class BookingLineSerializer(serializers.Serializer):
    ticket_type_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=50)


class BookingCreateSerializer(serializers.Serializer):
    event_id = serializers.IntegerField(min_value=1)
    items = BookingLineSerializer(many=True, allow_empty=False)

    def validate_items(self, value: list[dict]) -> list[dict]:
        ids = [line["ticket_type_id"] for line in value]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("Each ticket type may appear only once; combine the quantities.")
        return value


class PosSaleCreateSerializer(BookingCreateSerializer):
    buyer_name = serializers.CharField(max_length=160, required=False, allow_blank=True, default="")
    buyer_email = serializers.EmailField(required=False, allow_blank=True, default="")
    payment_method = serializers.ChoiceField(choices=["cash"], default="cash")


class PaymentSimulateSerializer(serializers.Serializer):
    outcome = serializers.ChoiceField(choices=["succeed", "fail"])


class ValidateTicketSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=128)


class BookingItemSerializer(serializers.ModelSerializer):
    ticket_type_name = serializers.CharField(source="ticket_type.name", read_only=True)
    line_total_minor = serializers.SerializerMethodField()

    class Meta:
        model = BookingItem
        fields = ["ticket_type_id", "ticket_type_name", "quantity", "unit_price_minor", "line_total_minor"]

    def get_line_total_minor(self, obj: BookingItem) -> int:
        return obj.quantity * obj.unit_price_minor


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id", "method", "status", "amount_minor", "provider_reference", "created_at", "completed_at"]


class BookingSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source="event.title", read_only=True)
    items = BookingItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id",
            "reference",
            "event_id",
            "event_title",
            "channel",
            "status",
            "total_minor",
            "currency",
            "buyer_name",
            "buyer_email",
            "expires_at",
            "confirmed_at",
            "created_at",
            "items",
            "payments",
        ]


class TicketSerializer(serializers.ModelSerializer):
    ticket_type_name = serializers.CharField(source="booking_item.ticket_type.name", read_only=True)
    booking_reference = serializers.CharField(source="booking.reference", read_only=True)
    event_id = serializers.IntegerField(source="booking.event_id", read_only=True)
    event_title = serializers.CharField(source="booking.event.title", read_only=True)
    venue = serializers.CharField(source="booking.event.venue", read_only=True)
    starts_at = serializers.DateTimeField(source="booking.event.starts_at", read_only=True)

    class Meta:
        model = ElectronicTicket
        fields = [
            "id",
            "ticket_number",
            "status",
            "ticket_type_name",
            "booking_reference",
            "event_id",
            "event_title",
            "venue",
            "starts_at",
            "issued_at",
        ]


class CheckInSerializer(serializers.ModelSerializer):
    ticket_number = serializers.CharField(source="ticket.ticket_number", read_only=True)
    event_title = serializers.CharField(source="ticket.booking.event.title", read_only=True)
    scanned_by_email = serializers.EmailField(source="scanned_by.email", read_only=True)

    class Meta:
        model = TicketCheckIn
        fields = ["id", "ticket_number", "event_title", "scanned_by_email", "checked_in_at"]
