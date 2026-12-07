import secrets
from dataclasses import dataclass
from datetime import timedelta

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import F, Q
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.common.exceptions import ConflictError, UnprocessableError
from apps.common.utils import generate_reference
from apps.events.models import Event, EventStaffAssignment, EventStatus, TicketType
from apps.finance.services import post_booking_revenue
from apps.ticketing.models import (
    Booking,
    BookingItem,
    BookingStatus,
    Channel,
    ElectronicTicket,
    Payment,
    PaymentMethod,
    PaymentStatus,
    TicketCheckIn,
    TicketStatus,
)

OUTCOME_SUCCEED = "succeed"
OUTCOME_FAIL = "fail"


@dataclass(frozen=True)
class CheckInResult:
    outcome: str
    ticket: ElectronicTicket | None


def expire_stale_holds(now=None) -> int:
    """Release inventory held by unpaid online bookings whose hold has lapsed."""
    now = now or timezone.now()
    stale_ids = list(
        Booking.objects.filter(status=BookingStatus.PENDING_PAYMENT, expires_at__lte=now).values_list("id", flat=True)
    )
    expired = 0
    for booking_id in stale_ids:
        with transaction.atomic():
            booking = Booking.objects.select_for_update().get(pk=booking_id)
            expired += int(_expire_locked(booking, now))
    return expired


def _expire_locked(booking: Booking, now) -> bool:
    if booking.status != BookingStatus.PENDING_PAYMENT or booking.expires_at is None or booking.expires_at > now:
        return False
    _release_reservations(booking)
    booking.status = BookingStatus.EXPIRED
    booking.save(update_fields=["status", "updated_at"])
    Payment.objects.filter(booking=booking, status=PaymentStatus.PENDING).update(
        status=PaymentStatus.FAILED, completed_at=now
    )
    return True


def _release_reservations(booking: Booking) -> None:
    for item in booking.items.all():
        TicketType.objects.filter(pk=item.ticket_type_id).update(
            quantity_reserved=F("quantity_reserved") - item.quantity
        )


def _ensure_sellable(event: Event, now, *, online: bool) -> None:
    if event.status != EventStatus.PUBLISHED:
        raise ConflictError("Tickets are not on sale for this event.")
    if event.ends_at <= now:
        raise ConflictError("This event has already ended.")
    if online and event.starts_at <= now:
        raise ConflictError("Online sales close once the event has started.")


def _lock_ticket_types(event: Event, items: list[dict]) -> dict[int, TicketType]:
    requested_ids = [item["ticket_type_id"] for item in items]
    locked = {
        ticket_type.id: ticket_type
        for ticket_type in TicketType.objects.select_for_update().filter(event=event, id__in=requested_ids).order_by("id")
    }
    if len(locked) != len(set(requested_ids)):
        raise ValidationError({"items": "One or more ticket types do not belong to this event."})
    return locked


def _price_lines(ticket_types: dict[int, TicketType], items: list[dict], now) -> list[tuple[TicketType, int]]:
    lines = []
    for item in items:
        ticket_type = ticket_types[item["ticket_type_id"]]
        quantity = item["quantity"]
        if not ticket_type.sale_start <= now < ticket_type.sale_end:
            raise ConflictError(f"{ticket_type.name} is not on sale right now.")
        if quantity > ticket_type.max_per_purchase:
            raise UnprocessableError(
                f"At most {ticket_type.max_per_purchase} {ticket_type.name} tickets can be bought per purchase."
            )
        if quantity > ticket_type.quantity_available:
            raise ConflictError(f"Only {ticket_type.quantity_available} {ticket_type.name} tickets are left.")
        lines.append((ticket_type, quantity))
    return lines


def _add_items(booking: Booking, lines: list[tuple[TicketType, int]], *, reserve: bool) -> None:
    counter_field = "quantity_reserved" if reserve else "quantity_sold"
    for ticket_type, quantity in lines:
        BookingItem.objects.create(
            booking=booking,
            ticket_type=ticket_type,
            quantity=quantity,
            unit_price_minor=ticket_type.price_minor,
        )
        TicketType.objects.filter(pk=ticket_type.pk).update(**{counter_field: F(counter_field) + quantity})


def create_online_booking(buyer, event_id: int, items: list[dict]) -> Booking:
    expire_stale_holds()
    now = timezone.now()
    with transaction.atomic():
        event = Event.objects.select_for_update().filter(pk=event_id).first()
        if event is None:
            raise NotFound("Event not found.")
        _ensure_sellable(event, now, online=True)
        ticket_types = _lock_ticket_types(event, items)
        lines = _price_lines(ticket_types, items, now)
        booking = Booking.objects.create(
            reference=generate_reference("EF"),
            event=event,
            channel=Channel.ONLINE,
            status=BookingStatus.PENDING_PAYMENT,
            buyer=buyer,
            buyer_name=buyer.get_full_name(),
            buyer_email=buyer.email,
            total_minor=sum(ticket_type.price_minor * quantity for ticket_type, quantity in lines),
            expires_at=now + timedelta(minutes=settings.TICKET_HOLD_MINUTES),
        )
        _add_items(booking, lines, reserve=True)
    return booking


def initiate_payment(booking_id: int) -> tuple[Payment, bool]:
    now = timezone.now()
    expire_stale_holds(now)
    with transaction.atomic():
        booking = Booking.objects.select_for_update().get(pk=booking_id)
        if booking.status == BookingStatus.CONFIRMED:
            raise ConflictError("This booking has already been paid.")
        if booking.status != BookingStatus.PENDING_PAYMENT or booking.expires_at <= now:
            raise ConflictError("This booking is no longer awaiting payment.")
        existing = booking.payments.filter(status=PaymentStatus.PENDING).first()
        if existing is not None:
            return existing, False
        payment = Payment.objects.create(
            booking=booking,
            method=PaymentMethod.SIMULATED_ONLINE,
            status=PaymentStatus.PENDING,
            amount_minor=booking.total_minor,
            provider_reference=generate_reference("SIM", 16),
        )
    return payment, True


def simulate_payment(payment_id: int, outcome: str) -> Payment:
    now = timezone.now()
    expired = False
    with transaction.atomic():
        payment = Payment.objects.select_for_update().get(pk=payment_id)
        booking = Booking.objects.select_for_update().get(pk=payment.booking_id)
        if payment.status != PaymentStatus.PENDING:
            raise ConflictError("This payment has already been processed.")
        if booking.status != BookingStatus.PENDING_PAYMENT:
            raise ConflictError("This booking is no longer awaiting payment.")
        if booking.expires_at is not None and booking.expires_at <= now:
            _expire_locked(booking, now)
            expired = True
        elif outcome == OUTCOME_SUCCEED:
            _confirm_booking(payment, booking, now)
        else:
            _fail_payment(payment, booking, now)
    if expired:
        raise ConflictError("The booking hold expired before payment was completed.")
    payment.refresh_from_db()
    return payment


def _confirm_booking(payment: Payment, booking: Booking, now) -> None:
    payment.status = PaymentStatus.SUCCEEDED
    payment.completed_at = now
    payment.save(update_fields=["status", "completed_at"])

    for item in booking.items.all():
        TicketType.objects.filter(pk=item.ticket_type_id).update(
            quantity_reserved=F("quantity_reserved") - item.quantity,
            quantity_sold=F("quantity_sold") + item.quantity,
        )

    booking.status = BookingStatus.CONFIRMED
    booking.confirmed_at = now
    booking.expires_at = None
    booking.save(update_fields=["status", "confirmed_at", "expires_at", "updated_at"])
    issue_tickets(booking)
    post_booking_revenue(booking)


def _fail_payment(payment: Payment, booking: Booking, now) -> None:
    payment.status = PaymentStatus.FAILED
    payment.completed_at = now
    payment.save(update_fields=["status", "completed_at"])
    _release_reservations(booking)
    booking.status = BookingStatus.PAYMENT_FAILED
    booking.save(update_fields=["status", "updated_at"])


def issue_tickets(booking: Booking) -> list[ElectronicTicket]:
    tickets = [
        ElectronicTicket(
            ticket_number="EFT" + secrets.token_hex(5).upper(),
            token=secrets.token_urlsafe(32),
            booking=booking,
            booking_item=item,
        )
        for item in booking.items.all()
        for _ in range(item.quantity)
    ]
    return ElectronicTicket.objects.bulk_create(tickets)


def create_pos_sale(seller, event_id: int, items: list[dict], buyer_name: str, buyer_email: str) -> Booking:
    now = timezone.now()
    with transaction.atomic():
        event = Event.objects.select_for_update().filter(pk=event_id).first()
        if event is None:
            raise NotFound("Event not found.")
        if not EventStaffAssignment.objects.filter(event=event, user=seller).exists():
            raise PermissionDenied("You are not assigned to this event.")
        _ensure_sellable(event, now, online=False)
        ticket_types = _lock_ticket_types(event, items)
        lines = _price_lines(ticket_types, items, now)
        total = sum(ticket_type.price_minor * quantity for ticket_type, quantity in lines)
        booking = Booking.objects.create(
            reference=generate_reference("POS"),
            event=event,
            channel=Channel.POS,
            status=BookingStatus.CONFIRMED,
            sold_by=seller,
            buyer_name=buyer_name,
            buyer_email=buyer_email,
            total_minor=total,
            confirmed_at=now,
        )
        _add_items(booking, lines, reserve=False)
        Payment.objects.create(
            booking=booking,
            method=PaymentMethod.CASH,
            status=PaymentStatus.SUCCEEDED,
            amount_minor=total,
            provider_reference=generate_reference("CSH", 12),
            completed_at=now,
        )
        issue_tickets(booking)
        post_booking_revenue(booking)
    return booking


def check_in_ticket(scanner, code: str) -> CheckInResult:
    with transaction.atomic():
        ticket = (
            ElectronicTicket.objects.select_for_update()
            .select_related("booking__event")
            .filter(Q(token=code) | Q(ticket_number=code))
            .first()
        )
        if ticket is None:
            return CheckInResult("not_found", None)

        event = ticket.booking.event
        if not EventStaffAssignment.objects.filter(event=event, user=scanner).exists():
            raise PermissionDenied("This ticket belongs to an event you are not assigned to.")
        if event.status == EventStatus.CANCELLED:
            return CheckInResult("event_cancelled", ticket)
        if ticket.booking.status != BookingStatus.CONFIRMED or ticket.status == TicketStatus.CANCELLED:
            return CheckInResult("invalid", ticket)
        if ticket.status == TicketStatus.CHECKED_IN:
            return CheckInResult("already_checked_in", ticket)

        try:
            with transaction.atomic():
                TicketCheckIn.objects.create(ticket=ticket, scanned_by=scanner)
        except IntegrityError:
            return CheckInResult("already_checked_in", ticket)

        ticket.status = TicketStatus.CHECKED_IN
        ticket.save(update_fields=["status"])
        return CheckInResult("valid", ticket)
