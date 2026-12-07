from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.accounts.models import OrganizerProfile
from apps.common.exceptions import ConflictError, UnprocessableError
from apps.common.utils import basis_points_of
from apps.finance.models import LedgerEntry, LedgerKind, PayoutAccount, PayoutRequest, PayoutStatus, PlatformSettings
from apps.ticketing.models import Booking


def _sum(queryset, field: str = "amount_minor") -> int:
    return queryset.aggregate(total=Sum(field))["total"] or 0


def post_booking_revenue(booking: Booking) -> None:
    """Record gross sales and the platform fee for a confirmed booking. Called once per booking."""
    fee_basis_points = PlatformSettings.load().fee_basis_points
    fee = basis_points_of(booking.total_minor, fee_basis_points)
    common = {
        "organizer_id": booking.event.organizer_id,
        "event_id": booking.event_id,
        "booking": booking,
        "channel": booking.channel,
    }
    LedgerEntry.objects.create(kind=LedgerKind.SALE, amount_minor=booking.total_minor, **common)
    if fee:
        LedgerEntry.objects.create(kind=LedgerKind.PLATFORM_FEE, amount_minor=-fee, **common)


def organizer_balance(profile: OrganizerProfile) -> dict:
    entries = LedgerEntry.objects.filter(organizer=profile)
    gross = _sum(entries.filter(kind=LedgerKind.SALE))
    fees = -_sum(entries.filter(kind=LedgerKind.PLATFORM_FEE))
    paid_out = -_sum(entries.filter(kind=LedgerKind.PAYOUT))
    pending = _sum(PayoutRequest.objects.filter(organizer=profile, status=PayoutStatus.PENDING))
    net = gross - fees

    sales_by_channel = {
        row["channel"]: row["total"]
        for row in entries.filter(kind=LedgerKind.SALE).order_by().values("channel").annotate(total=Sum("amount_minor"))
    }
    return {
        "gross_minor": gross,
        "platform_fees_minor": fees,
        "net_minor": net,
        "paid_out_minor": paid_out,
        "pending_payouts_minor": pending,
        "available_minor": net - paid_out - pending,
        "online_sales_minor": sales_by_channel.get("online", 0),
        "pos_sales_minor": sales_by_channel.get("pos", 0),
    }


def request_payout(profile: OrganizerProfile, account: PayoutAccount, amount_minor: int) -> PayoutRequest:
    with transaction.atomic():
        # Locking the organizer serializes concurrent payout requests for the same balance.
        OrganizerProfile.objects.select_for_update().get(pk=profile.pk)
        if PayoutRequest.objects.filter(organizer=profile, status=PayoutStatus.PENDING).exists():
            raise ConflictError("You already have a payout request awaiting review.")
        available = organizer_balance(profile)["available_minor"]
        if amount_minor > available:
            raise UnprocessableError(f"Requested amount exceeds your available balance of {available} santim.")
        return PayoutRequest.objects.create(organizer=profile, payout_account=account, amount_minor=amount_minor)


def approve_payout(payout_id: int, reviewer, notes: str) -> PayoutRequest:
    organizer_id = PayoutRequest.objects.values_list("organizer_id", flat=True).get(pk=payout_id)
    with transaction.atomic():
        OrganizerProfile.objects.select_for_update().get(pk=organizer_id)
        payout = PayoutRequest.objects.select_for_update().get(pk=payout_id)
        if payout.status != PayoutStatus.PENDING:
            raise ConflictError("Only pending payout requests can be approved.")
        ledger_total = _sum(LedgerEntry.objects.filter(organizer_id=organizer_id))
        if ledger_total < payout.amount_minor:
            raise UnprocessableError("The organizer's ledger no longer covers this payout.")

        LedgerEntry.objects.create(
            organizer_id=organizer_id,
            payout_request=payout,
            kind=LedgerKind.PAYOUT,
            amount_minor=-payout.amount_minor,
        )
        payout.status = PayoutStatus.APPROVED
        payout.admin_notes = notes
        payout.reviewed_by = reviewer
        payout.reviewed_at = timezone.now()
        payout.save(update_fields=["status", "admin_notes", "reviewed_by", "reviewed_at"])
    return payout


def reject_payout(payout_id: int, reviewer, notes: str) -> PayoutRequest:
    organizer_id = PayoutRequest.objects.values_list("organizer_id", flat=True).get(pk=payout_id)
    with transaction.atomic():
        OrganizerProfile.objects.select_for_update().get(pk=organizer_id)
        payout = PayoutRequest.objects.select_for_update().get(pk=payout_id)
        if payout.status != PayoutStatus.PENDING:
            raise ConflictError("Only pending payout requests can be rejected.")
        payout.status = PayoutStatus.REJECTED
        payout.admin_notes = notes
        payout.reviewed_by = reviewer
        payout.reviewed_at = timezone.now()
        payout.save(update_fields=["status", "admin_notes", "reviewed_by", "reviewed_at"])
    return payout
