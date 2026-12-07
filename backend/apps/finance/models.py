from django.conf import settings
from django.core.validators import MaxValueValidator
from django.db import models
from django.db.models import Q


class PlatformSettings(models.Model):
    fee_basis_points = models.PositiveIntegerField(
        default=500,
        validators=[MaxValueValidator(10_000)],
        help_text="Platform fee charged to organizers, in basis points (500 = 5%).",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(id=1), name="platform_settings_singleton"),
        ]

    @classmethod
    def load(cls) -> "PlatformSettings":
        settings_row, _ = cls.objects.get_or_create(
            pk=1,
            defaults={"fee_basis_points": settings.PLATFORM_FEE_BASIS_POINTS_DEFAULT},
        )
        return settings_row


class PayoutAccount(models.Model):
    organizer = models.ForeignKey(
        "accounts.OrganizerProfile", on_delete=models.PROTECT, related_name="payout_accounts"
    )
    bank_name = models.CharField(max_length=120)
    account_name = models.CharField(max_length=160)
    account_number_last4 = models.CharField(max_length=4, help_text="Only the last four digits are stored.")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.bank_name} ****{self.account_number_last4}"


class PayoutStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"


class PayoutRequest(models.Model):
    organizer = models.ForeignKey(
        "accounts.OrganizerProfile", on_delete=models.PROTECT, related_name="payout_requests"
    )
    payout_account = models.ForeignKey(PayoutAccount, on_delete=models.PROTECT, related_name="requests")
    amount_minor = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=PayoutStatus.choices, default=PayoutStatus.PENDING, db_index=True)
    admin_notes = models.TextField(blank=True)
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="reviewed_payouts"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-requested_at", "-id"]
        constraints = [
            models.CheckConstraint(condition=Q(amount_minor__gte=1), name="payout_amount_positive"),
            models.UniqueConstraint(
                fields=["organizer"],
                condition=Q(status=PayoutStatus.PENDING),
                name="one_pending_payout_per_organizer",
            ),
        ]


class LedgerKind(models.TextChoices):
    SALE = "sale", "Ticket sale"
    PLATFORM_FEE = "platform_fee", "Platform fee"
    PAYOUT = "payout", "Payout"


class LedgerEntry(models.Model):
    """Append-only record of organizer money. Balances are derived from these rows, never stored."""

    organizer = models.ForeignKey(
        "accounts.OrganizerProfile", on_delete=models.PROTECT, related_name="ledger_entries"
    )
    event = models.ForeignKey(
        "events.Event", on_delete=models.PROTECT, null=True, blank=True, related_name="ledger_entries"
    )
    booking = models.ForeignKey(
        "ticketing.Booking", on_delete=models.PROTECT, null=True, blank=True, related_name="ledger_entries"
    )
    payout_request = models.ForeignKey(
        PayoutRequest, on_delete=models.PROTECT, null=True, blank=True, related_name="ledger_entries"
    )
    kind = models.CharField(max_length=20, choices=LedgerKind.choices)
    channel = models.CharField(max_length=20, blank=True, default="")
    amount_minor = models.BigIntegerField(help_text="Positive for income, negative for fees and payouts.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(kind=LedgerKind.SALE, amount_minor__gte=0)
                    | Q(kind=LedgerKind.PLATFORM_FEE, amount_minor__lt=0)
                    | Q(kind=LedgerKind.PAYOUT, amount_minor__lt=0)
                ),
                name="ledger_sign_matches_kind",
            ),
            models.UniqueConstraint(
                fields=["booking", "kind"],
                condition=Q(booking__isnull=False),
                name="ledger_once_per_booking_kind",
            ),
            models.UniqueConstraint(
                fields=["payout_request", "kind"],
                condition=Q(payout_request__isnull=False),
                name="ledger_once_per_payout",
            ),
        ]
