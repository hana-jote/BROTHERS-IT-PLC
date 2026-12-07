from django.db.models import QuerySet

from apps.accounts.models import Role
from apps.accounts.permissions import organizer_profile_for
from apps.events.models import EventStaffAssignment
from apps.ticketing.models import Booking, ElectronicTicket, TicketCheckIn


def visible_bookings(user) -> QuerySet[Booking]:
    queryset = Booking.objects.select_related("event", "buyer", "sold_by").prefetch_related(
        "items__ticket_type", "payments"
    )
    if user.role == Role.ADMIN:
        return queryset
    if user.role == Role.ATTENDEE:
        return queryset.filter(buyer=user)
    if user.role == Role.POS:
        return queryset.filter(sold_by=user)
    profile = organizer_profile_for(user)
    if profile is not None:
        return queryset.filter(event__organizer=profile)
    return queryset.none()


def visible_tickets(user) -> QuerySet[ElectronicTicket]:
    queryset = ElectronicTicket.objects.select_related("booking__event", "booking_item__ticket_type")
    if user.role == Role.ADMIN:
        return queryset
    if user.role == Role.ATTENDEE:
        return queryset.filter(booking__buyer=user)
    if user.role == Role.POS:
        return queryset.filter(booking__sold_by=user)
    profile = organizer_profile_for(user)
    if profile is not None:
        return queryset.filter(booking__event__organizer=profile)
    return queryset.none()


def visible_check_ins(user) -> QuerySet[TicketCheckIn]:
    queryset = TicketCheckIn.objects.select_related("ticket__booking__event", "scanned_by")
    if user.role == Role.ADMIN:
        return queryset
    if user.role == Role.SCANNER:
        assigned = EventStaffAssignment.objects.filter(user=user).values("event_id")
        return queryset.filter(ticket__booking__event_id__in=assigned)
    profile = organizer_profile_for(user)
    if profile is not None:
        return queryset.filter(ticket__booking__event__organizer=profile)
    return queryset.none()
