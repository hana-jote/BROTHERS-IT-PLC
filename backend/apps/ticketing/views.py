import io

import qrcode
import qrcode.image.svg
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAttendee, IsPosStaff, IsScanner
from apps.ticketing.models import Channel, Payment
from apps.ticketing.selectors import visible_bookings, visible_check_ins, visible_tickets
from apps.ticketing.serializers import (
    BookingCreateSerializer,
    BookingSerializer,
    CheckInSerializer,
    PaymentSerializer,
    PaymentSimulateSerializer,
    PosSaleCreateSerializer,
    TicketSerializer,
    ValidateTicketSerializer,
)
from apps.ticketing.services import (
    OUTCOME_FAIL,
    OUTCOME_SUCCEED,
    check_in_ticket,
    create_online_booking,
    create_pos_sale,
    initiate_payment,
    simulate_payment,
)

CHECK_IN_STATUS_CODES = {
    "valid": status.HTTP_200_OK,
    "already_checked_in": status.HTTP_409_CONFLICT,
    "invalid": status.HTTP_422_UNPROCESSABLE_ENTITY,
    "event_cancelled": status.HTTP_422_UNPROCESSABLE_ENTITY,
    "not_found": status.HTTP_404_NOT_FOUND,
}


class BookingListCreateView(generics.ListCreateAPIView):
    def get_permissions(self):
        return [IsAttendee()] if self.request.method == "POST" else [IsAuthenticated()]

    def get_serializer_class(self):
        return BookingCreateSerializer if self.request.method == "POST" else BookingSerializer

    def get_queryset(self):
        return visible_bookings(self.request.user)

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = create_online_booking(
            buyer=request.user,
            event_id=serializer.validated_data["event_id"],
            items=serializer.validated_data["items"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class BookingDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = BookingSerializer

    def get_queryset(self):
        return visible_bookings(self.request.user)


class BookingPaymentView(APIView):
    permission_classes = [IsAttendee]

    def post(self, request: Request, pk: int) -> Response:
        booking = get_object_or_404(visible_bookings(request.user), pk=pk)
        payment, created = initiate_payment(booking.id)
        return Response(
            PaymentSerializer(payment).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class PaymentSimulateView(APIView):
    permission_classes = [IsAttendee]

    def post(self, request: Request, pk: int) -> Response:
        payment = get_object_or_404(Payment.objects.filter(booking__buyer=request.user), pk=pk)
        serializer = PaymentSimulateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        outcome = OUTCOME_SUCCEED if serializer.validated_data["outcome"] == "succeed" else OUTCOME_FAIL
        payment = simulate_payment(payment.id, outcome)
        return Response(PaymentSerializer(payment).data)


class PosSaleListCreateView(generics.ListCreateAPIView):
    def get_permissions(self):
        return [IsPosStaff()] if self.request.method == "POST" else [IsAuthenticated()]

    def get_serializer_class(self):
        return PosSaleCreateSerializer if self.request.method == "POST" else BookingSerializer

    def get_queryset(self):
        return visible_bookings(self.request.user).filter(channel=Channel.POS)

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = PosSaleCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        booking = create_pos_sale(
            seller=request.user,
            event_id=data["event_id"],
            items=data["items"],
            buyer_name=data["buyer_name"],
            buyer_email=data["buyer_email"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class TicketListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = TicketSerializer

    def get_queryset(self):
        return visible_tickets(self.request.user)


class TicketQrView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, pk: int) -> HttpResponse:
        ticket = get_object_or_404(visible_tickets(request.user), pk=pk)
        image = qrcode.make(ticket.token, image_factory=qrcode.image.svg.SvgPathImage)
        buffer = io.BytesIO()
        image.save(buffer)
        response = HttpResponse(buffer.getvalue(), content_type="image/svg+xml")
        response["Cache-Control"] = "private, no-store"
        return response


class TicketValidateView(APIView):
    permission_classes = [IsScanner]

    def post(self, request: Request) -> Response:
        serializer = ValidateTicketSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = check_in_ticket(request.user, serializer.validated_data["code"])
        body = {"result": result.outcome}
        if result.ticket is not None:
            body["ticket"] = TicketSerializer(result.ticket).data
        return Response(body, status=CHECK_IN_STATUS_CODES[result.outcome])


class AttendanceListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CheckInSerializer

    def get_queryset(self):
        return visible_check_ins(self.request.user)


