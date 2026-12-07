from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Role
from apps.accounts.permissions import IsAdmin, IsApprovedOrganizer, organizer_profile_for
from apps.events.models import Event, EventStaffAssignment, EventStatus
from apps.finance.models import LedgerEntry, LedgerKind, PayoutAccount, PayoutRequest, PayoutStatus, PlatformSettings
from apps.finance.serializers import (
    PayoutAccountSerializer,
    PayoutCreateSerializer,
    PayoutRequestSerializer,
    PayoutReviewSerializer,
    PlatformSettingsSerializer,
)
from apps.finance.services import approve_payout, organizer_balance, reject_payout, request_payout
from apps.ticketing.models import Booking, BookingItem, BookingStatus, Channel, ElectronicTicket, TicketStatus
from apps.ticketing.selectors import visible_check_ins


class OrganizerBalanceView(APIView):
    permission_classes = [IsApprovedOrganizer]

    def get(self, request: Request) -> Response:
        return Response(organizer_balance(organizer_profile_for(request.user)))


class PayoutAccountListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsApprovedOrganizer]
    serializer_class = PayoutAccountSerializer

    def get_queryset(self):
        return PayoutAccount.objects.filter(organizer=organizer_profile_for(self.request.user), is_active=True)

    def perform_create(self, serializer) -> None:
        serializer.save(organizer=organizer_profile_for(self.request.user))


class PayoutListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsApprovedOrganizer]

    def get_serializer_class(self):
        return PayoutCreateSerializer if self.request.method == "POST" else PayoutRequestSerializer

    def get_queryset(self):
        return PayoutRequest.objects.select_related("organizer").filter(organizer=organizer_profile_for(self.request.user))

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = PayoutCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = organizer_profile_for(request.user)
        account = PayoutAccount.objects.filter(
            pk=serializer.validated_data["payout_account_id"], organizer=profile, is_active=True
        ).first()
        if account is None:
            raise NotFound("Payout account not found.")
        payout = request_payout(profile, account, serializer.validated_data["amount_minor"])
        return Response(PayoutRequestSerializer(payout).data, status=status.HTTP_201_CREATED)


class AdminPayoutListView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = PayoutRequestSerializer

    def get_queryset(self):
        queryset = PayoutRequest.objects.select_related("organizer")
        status_filter = self.request.query_params.get("status")
        if status_filter in PayoutStatus.values:
            queryset = queryset.filter(status=status_filter)
        return queryset


class AdminPayoutReviewView(APIView):
    permission_classes = [IsAdmin]
    decide = staticmethod(lambda payout_id, reviewer, notes: None)

    def post(self, request: Request, pk: int) -> Response:
        serializer = PayoutReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payout = self.decide(pk, request.user, serializer.validated_data["notes"])
        return Response(PayoutRequestSerializer(payout).data)


class AdminPayoutApproveView(AdminPayoutReviewView):
    decide = staticmethod(approve_payout)


class AdminPayoutRejectView(AdminPayoutReviewView):
    decide = staticmethod(reject_payout)


class AdminSettingsView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = PlatformSettingsSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self) -> PlatformSettings:
        return PlatformSettings.load()


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        user = request.user
        if user.role == Role.ADMIN:
            return Response(self._admin_summary())
        if user.role == Role.ORGANIZER:
            return Response(self._organizer_summary(user))
        if user.role == Role.POS:
            return Response(self._pos_summary(user))
        if user.role == Role.SCANNER:
            return Response(self._scanner_summary(user))
        return Response(self._attendee_summary(user))

    def _admin_summary(self) -> dict:
        ledger = LedgerEntry.objects.all()
        return {
            "role": Role.ADMIN,
            "events_published": Event.objects.filter(status=EventStatus.PUBLISHED).count(),
            "tickets_issued": ElectronicTicket.objects.exclude(status=TicketStatus.CANCELLED).count(),
            "gross_sales_minor": ledger.filter(kind=LedgerKind.SALE).aggregate(t=Sum("amount_minor"))["t"] or 0,
            "platform_fees_minor": -(ledger.filter(kind=LedgerKind.PLATFORM_FEE).aggregate(t=Sum("amount_minor"))["t"] or 0),
            "online_sales_minor": ledger.filter(kind=LedgerKind.SALE, channel=Channel.ONLINE).aggregate(
                t=Sum("amount_minor")
            )["t"] or 0,
            "pos_sales_minor": ledger.filter(kind=LedgerKind.SALE, channel=Channel.POS).aggregate(
                t=Sum("amount_minor")
            )["t"] or 0,
            "pending_payouts": PayoutRequest.objects.filter(status=PayoutStatus.PENDING).count(),
            "fee_basis_points": PlatformSettings.load().fee_basis_points,
        }

    def _organizer_summary(self, user) -> dict:
        profile = organizer_profile_for(user)
        if not profile.is_approved:
            return {"role": Role.ORGANIZER, "organizer_status": profile.status}
        events = Event.objects.filter(organizer=profile)
        return {
            "role": Role.ORGANIZER,
            "organizer_status": profile.status,
            "events_by_status": {
                row["status"]: row["total"]
                for row in events.order_by().values("status").annotate(total=Count("id"))
            },
            "tickets_sold": BookingItem.objects.filter(
                booking__event__organizer=profile, booking__status=BookingStatus.CONFIRMED
            ).aggregate(t=Sum("quantity"))["t"] or 0,
            "balance": organizer_balance(profile),
        }

    def _pos_summary(self, user) -> dict:
        sales = Booking.objects.filter(sold_by=user, channel=Channel.POS, status=BookingStatus.CONFIRMED)
        today = timezone.localdate()
        return {
            "role": Role.POS,
            "sales_total": sales.count(),
            "sales_today": sales.filter(confirmed_at__date=today).count(),
            "amount_today_minor": sales.filter(confirmed_at__date=today).aggregate(t=Sum("total_minor"))["t"] or 0,
        }

    def _scanner_summary(self, user) -> dict:
        return {
            "role": Role.SCANNER,
            "assigned_events": EventStaffAssignment.objects.filter(user=user).count(),
            "check_ins": visible_check_ins(user).count(),
        }

    def _attendee_summary(self, user) -> dict:
        now = timezone.now()
        valid_tickets = ElectronicTicket.objects.filter(
            booking__buyer=user, status=TicketStatus.VALID, booking__event__starts_at__gte=now
        )
        return {
            "role": Role.ATTENDEE,
            "upcoming_tickets": valid_tickets.count(),
            "bookings": Booking.objects.filter(buyer=user).count(),
        }
