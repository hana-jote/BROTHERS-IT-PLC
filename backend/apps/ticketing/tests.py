from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from apps.accounts.models import OrganizerProfile, OrganizerStatus, Role, User
from apps.common.exceptions import ConflictError, UnprocessableError
from apps.events.models import Event, EventStaffAssignment, EventStatus, TicketType
from apps.finance.models import PayoutAccount, PayoutStatus
from apps.finance.services import approve_payout, organizer_balance, request_payout
from apps.ticketing import services
from apps.ticketing.models import Booking, BookingStatus, ElectronicTicket

PASSWORD = "long-password-1"


class TicketingFlowTests(TestCase):
    def setUp(self) -> None:
        now = timezone.now()
        organizer_user = User.objects.create_user("organizer@example.com", PASSWORD, role=Role.ORGANIZER)
        self.organizer = OrganizerProfile.objects.create(
            user=organizer_user, organization_name="Addis Live", status=OrganizerStatus.APPROVED
        )
        self.buyer = User.objects.create_user("buyer@example.com", PASSWORD, first_name="Abebe", last_name="Kebede")
        self.scanner = User.objects.create_user(
            "scanner@example.com", PASSWORD, role=Role.SCANNER, organizer=self.organizer
        )
        self.pos = User.objects.create_user("pos@example.com", PASSWORD, role=Role.POS, organizer=self.organizer)
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="Jazz Night",
            venue="Hall",
            starts_at=now + timedelta(days=3),
            ends_at=now + timedelta(days=3, hours=3),
            status=EventStatus.PUBLISHED,
        )
        self.general = TicketType.objects.create(
            event=self.event,
            name="General",
            price_minor=50_000,
            quantity_total=2,
            sale_start=now - timedelta(days=1),
            sale_end=now + timedelta(days=2),
            max_per_purchase=5,
        )
        EventStaffAssignment.objects.create(event=self.event, user=self.scanner)
        EventStaffAssignment.objects.create(event=self.event, user=self.pos)

    def _buy_online(self, quantity: int) -> Booking:
        return services.create_online_booking(
            self.buyer, self.event.id, [{"ticket_type_id": self.general.id, "quantity": quantity}]
        )

    def _pay(self, booking: Booking, outcome: str) -> None:
        payment, _ = services.initiate_payment(booking.id)
        services.simulate_payment(payment.id, outcome)

    def test_successful_online_purchase_issues_tickets_and_records_fee(self) -> None:
        booking = self._buy_online(2)
        self.assertEqual(booking.total_minor, 100_000)

        self._pay(booking, services.OUTCOME_SUCCEED)

        booking.refresh_from_db()
        self.general.refresh_from_db()
        self.assertEqual(booking.status, BookingStatus.CONFIRMED)
        self.assertEqual(ElectronicTicket.objects.filter(booking=booking).count(), 2)
        self.assertEqual((self.general.quantity_reserved, self.general.quantity_sold), (0, 2))

        balance = organizer_balance(self.organizer)
        self.assertEqual(balance["gross_minor"], 100_000)
        self.assertEqual(balance["platform_fees_minor"], 5_000)
        self.assertEqual(balance["available_minor"], 95_000)

    def test_failed_payment_releases_held_inventory(self) -> None:
        booking = self._buy_online(2)

        self._pay(booking, services.OUTCOME_FAIL)

        booking.refresh_from_db()
        self.general.refresh_from_db()
        self.assertEqual(booking.status, BookingStatus.PAYMENT_FAILED)
        self.assertEqual((self.general.quantity_reserved, self.general.quantity_sold), (0, 0))
        self.assertEqual(self.general.quantity_available, 2)

    def test_second_buyer_cannot_oversell_held_tickets(self) -> None:
        self._buy_online(2)

        with self.assertRaises(ConflictError):
            self._buy_online(1)

    def test_pos_sale_issues_one_check_in_per_ticket(self) -> None:
        booking = services.create_pos_sale(
            self.pos,
            self.event.id,
            [{"ticket_type_id": self.general.id, "quantity": 1}],
            buyer_name="Walk-in",
            buyer_email="walkin@example.com",
        )
        ticket = ElectronicTicket.objects.get(booking=booking)

        first = services.check_in_ticket(self.scanner, ticket.token)
        second = services.check_in_ticket(self.scanner, ticket.token)

        self.assertEqual(first.outcome, "valid")
        self.assertEqual(second.outcome, "already_checked_in")

    def test_scanner_without_assignment_is_refused(self) -> None:
        booking = self._buy_online(1)
        self._pay(booking, services.OUTCOME_SUCCEED)
        ticket = ElectronicTicket.objects.get(booking=booking)
        stranger = User.objects.create_user("stranger@example.com", PASSWORD, role=Role.SCANNER, organizer=self.organizer)

        with self.assertRaises(PermissionDenied):
            services.check_in_ticket(stranger, ticket.token)


class PayoutTests(TestCase):
    def setUp(self) -> None:
        now = timezone.now()
        organizer_user = User.objects.create_user("payouts@example.com", PASSWORD, role=Role.ORGANIZER)
        self.organizer = OrganizerProfile.objects.create(
            user=organizer_user, organization_name="Abyssinia Events", status=OrganizerStatus.APPROVED
        )
        self.admin = User.objects.create_user("admin@example.com", PASSWORD, role=Role.ADMIN, is_staff=True)
        self.account = PayoutAccount.objects.create(
            organizer=self.organizer, bank_name="CBE", account_name="Abyssinia Events", account_number_last4="1234"
        )
        event = Event.objects.create(
            organizer=self.organizer,
            title="Expo",
            venue="Hall",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=4),
            status=EventStatus.PUBLISHED,
        )
        ticket_type = TicketType.objects.create(
            event=event,
            name="Standard",
            price_minor=100_000,
            quantity_total=1,
            sale_start=now - timedelta(days=1),
            sale_end=now + timedelta(days=4),
        )
        buyer = User.objects.create_user("expo-buyer@example.com", PASSWORD)
        booking = services.create_online_booking(buyer, event.id, [{"ticket_type_id": ticket_type.id, "quantity": 1}])
        payment, _ = services.initiate_payment(booking.id)
        services.simulate_payment(payment.id, services.OUTCOME_SUCCEED)

    def test_payout_cannot_exceed_available_balance(self) -> None:
        with self.assertRaises(UnprocessableError):
            request_payout(self.organizer, self.account, 96_000)

    def test_only_one_pending_payout_per_organizer(self) -> None:
        request_payout(self.organizer, self.account, 10_000)

        with self.assertRaises(ConflictError):
            request_payout(self.organizer, self.account, 10_000)

    def test_approved_payout_reduces_available_balance(self) -> None:
        payout = request_payout(self.organizer, self.account, 40_000)

        approve_payout(payout.id, self.admin, "Transferred")

        payout.refresh_from_db()
        balance = organizer_balance(self.organizer)
        self.assertEqual(payout.status, PayoutStatus.APPROVED)
        self.assertEqual(balance["paid_out_minor"], 40_000)
        self.assertEqual(balance["available_minor"], 55_000)
