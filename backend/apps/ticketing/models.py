from django.conf import settings
from django.db import models
from django.db.models import Q


class Channel(models.TextChoices):
    ONLINE = "online", "Online"
    POS = "pos", "Point of sale"


class BookingStatus(models.TextChoices):
    PENDING_PAYMENT = "pending_payment", "Awaiting payment"
    CONFIRMED = "confirmed", "Confirmed"
    PAYMENT_FAILED = "payment_failed", "Payment failed"
    EXPIRED = "expired", "Hold expired"


class PaymentMethod(models.TextChoices):
    SIMULATED_ONLINE = "simulated_online", "Simulated online payment"
    CASH = "cash", "Cash"


class PaymentStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    SUCCEEDED = "succeeded", "Succeeded"
    FAILED = "failed", "Failed"


class TicketStatus(models.TextChoices):
    VALID = "valid", "Valid"
    CHECKED_IN = "checked_in", "Checked in"
    CANCELLED = "cancelled", "Cancelled"


class Booking(models.Model):
    reference = models.CharField(max_length=20, unique=True)
    event = models.ForeignKey("events.Event", on_delete=models.PROTECT, related_name="bookings")
    channel = models.CharField(max_length=20, choices=Channel.choices)
    status = models.CharField(max_length=30, choices=BookingStatus.choices, default=BookingStatus.PENDING_PAYMENT)
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="bookings"
    )
    buyer_name = models.CharField(max_length=160, blank=True)
    buyer_email = models.EmailField(blank=True)
    sold_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="pos_sales"
    )
    total_minor = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="ETB")
    expires_at = models.DateTimeField(null=True, blank=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [models.Index(fields=["status", "expires_at"], name="booking_hold_idx")]
        constraints = [
            models.CheckConstraint(
                condition=Q(channel="online", buyer__isnull=False) | Q(channel="pos", sold_by__isnull=False),
                name="booking_channel_has_owner",
            ),
        ]

    def __str__(self) -> str:
        return self.reference


class BookingItem(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name="items")
    ticket_type = models.ForeignKey("events.TicketType", on_delete=models.PROTECT, related_name="booking_items")
    quantity = models.PositiveIntegerField()
    unit_price_minor = models.PositiveIntegerField(help_text="Price snapshot taken when the booking was made.")

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(quantity__gte=1), name="booking_item_quantity_positive"),
            models.UniqueConstraint(fields=["booking", "ticket_type"], name="unique_ticket_type_per_booking"),
        ]


class Payment(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name="payments")
    method = models.CharField(max_length=30, choices=PaymentMethod.choices)
    status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    amount_minor = models.PositiveIntegerField()
    provider_reference = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["booking"], condition=Q(status=PaymentStatus.PENDING), name="one_pending_payment_per_booking"
            ),
            models.UniqueConstraint(
                fields=["booking"], condition=Q(status=PaymentStatus.SUCCEEDED), name="one_successful_payment_per_booking"
            ),
        ]


class ElectronicTicket(models.Model):
    ticket_number = models.CharField(max_length=24, unique=True)
    token = models.CharField(max_length=64, unique=True, help_text="Secret identifier encoded in the QR code.")
    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name="tickets")
    booking_item = models.ForeignKey(BookingItem, on_delete=models.PROTECT, related_name="tickets")
    status = models.CharField(max_length=20, choices=TicketStatus.choices, default=TicketStatus.VALID, db_index=True)
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]


class TicketCheckIn(models.Model):
    ticket = models.OneToOneField(ElectronicTicket, on_delete=models.PROTECT, related_name="check_in")
    scanned_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="check_ins")
    checked_in_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-checked_in_at"]
