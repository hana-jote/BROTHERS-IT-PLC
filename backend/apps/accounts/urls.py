from django.urls import path

from apps.accounts.views import (
    AdminOrganizerApproveView,
    AdminOrganizerListView,
    AdminOrganizerRejectView,
    LoginView,
    LogoutView,
    MeView,
    OrganizerRegisterView,
    RegisterView,
)

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("organizers/register/", OrganizerRegisterView.as_view(), name="organizer-register"),
    path("admin/organizers/", AdminOrganizerListView.as_view(), name="admin-organizers"),
    path("admin/organizers/<int:pk>/approve/", AdminOrganizerApproveView.as_view(), name="admin-organizer-approve"),
    path("admin/organizers/<int:pk>/reject/", AdminOrganizerRejectView.as_view(), name="admin-organizer-reject"),
]
