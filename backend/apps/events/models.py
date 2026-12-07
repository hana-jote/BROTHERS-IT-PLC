from django.conf import settings
from django.db import models
from django.db.models import F, Q


class EventCategory(models.TextChoices):
    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    WORKSHOP = "workshop", "Workshop"
    SPORTS = "sports", "Sports"
    OTHER = "other", "Other"


class EventStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    PUBLISHED = "published", "Published"
    CANCELLED = "cancelled", "Cancelled"


class Event(models.Model):
    organizer = models.ForeignKey(
        "accounts.OrganizerProfile", on_delete=models.PROTECT, related_name="events"
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=20, choices=EventCategory.choices, default=EventCategory.OTHER)
    venue = models.CharField(max_length=255)
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    image_url = models.URLField(blank=True)
    status = models.CharField(max_length=20, choices=EventStatus.choices, default=EventStatus.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at", "id"]
        indexes = [models.Index(fields=["status", "starts_at"], name="event_status_start_idx")]
        constraints = [
            models.CheckConstraint(condition=Q(ends_at__gt=F("starts_at")), name="event_ends_after_start"),
        ]

    def __str__(self) -> str:
        return self.title


class TicketType(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="ticket_types")
    name = models.CharField(max_length=100)
    price_minor = models.PositiveIntegerField(help_text="Price in santim (1 ETB = 100 santim).")
    quantity_total = models.PositiveIntegerField()
    quantity_reserved = models.PositiveIntegerField(default=0, help_text="Held by unpaid online bookings.")
    quantity_sold = models.PositiveIntegerField(default=0, help_text="Paid online or POS sales.")
    sale_start = models.DateTimeField()
    sale_end = models.DateTimeField()
    max_per_purchase = models.PositiveIntegerField(default=10)

    class Meta:
        ordering = ["price_minor", "id"]
        constraints = [
            models.CheckConstraint(condition=Q(quantity_total__gte=1), name="ticket_total_positive"),
            models.CheckConstraint(
                condition=Q(quantity_total__gte=F("quantity_reserved") + F("quantity_sold")),
                name="ticket_inventory_not_oversold",
            ),
            models.CheckConstraint(condition=Q(sale_end__gt=F("sale_start")), name="ticket_sale_window_valid"),
            models.CheckConstraint(condition=Q(max_per_purchase__gte=1), name="ticket_max_per_purchase_positive"),
        ]

    def __str__(self) -> str:
        return f"{self.event.title}: {self.name}"

    @property
    def quantity_available(self) -> int:
        return self.quantity_total - self.quantity_reserved - self.quantity_sold


class EventStaffAssignment(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="staff_assignments")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="event_assignments"
    )
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["event", "user"], name="unique_event_staff_assignment"),
        ]


class SavedEvent(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_events")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="saved_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "event"], name="unique_saved_event"),
        ]

    def __str__(self) -> str:
        return f"{self.user} saved {self.event}"
