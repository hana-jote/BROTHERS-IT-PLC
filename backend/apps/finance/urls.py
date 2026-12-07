from django.urls import path

from apps.finance.views import (
    AdminPayoutApproveView,
    AdminPayoutListView,
    AdminPayoutRejectView,
    AdminSettingsView,
    DashboardView,
    OrganizerBalanceView,
    PayoutAccountListCreateView,
    PayoutListCreateView,
)

urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("organizer/balance/", OrganizerBalanceView.as_view(), name="organizer-balance"),
    path("organizer/payout-accounts/", PayoutAccountListCreateView.as_view(), name="payout-accounts"),
    path("organizer/payouts/", PayoutListCreateView.as_view(), name="payouts"),
    path("admin/payouts/", AdminPayoutListView.as_view(), name="admin-payouts"),
    path("admin/payouts/<int:pk>/approve/", AdminPayoutApproveView.as_view(), name="admin-payout-approve"),
    path("admin/payouts/<int:pk>/reject/", AdminPayoutRejectView.as_view(), name="admin-payout-reject"),
    path("admin/settings/", AdminSettingsView.as_view(), name="admin-settings"),
]
