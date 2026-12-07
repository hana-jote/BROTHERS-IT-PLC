from django.urls import path

from apps.ticketing.views import (
    AttendanceListView,
    BookingDetailView,
    BookingListCreateView,
    BookingPaymentView,
    PaymentSimulateView,
    PosSaleListCreateView,
    TicketListView,
    TicketQrView,
    TicketValidateView,
)

urlpatterns = [
    path("bookings/", BookingListCreateView.as_view(), name="bookings"),
    path("bookings/<int:pk>/", BookingDetailView.as_view(), name="booking-detail"),
    path("bookings/<int:pk>/payments/", BookingPaymentView.as_view(), name="booking-payments"),
    path("payments/<int:pk>/simulate/", PaymentSimulateView.as_view(), name="payment-simulate"),
    path("pos/sales/", PosSaleListCreateView.as_view(), name="pos-sales"),
    path("tickets/", TicketListView.as_view(), name="tickets"),
    path("tickets/<int:pk>/qr/", TicketQrView.as_view(), name="ticket-qr"),
    path("tickets/validate/", TicketValidateView.as_view(), name="ticket-validate"),
    path("attendance/", AttendanceListView.as_view(), name="attendance"),
]
