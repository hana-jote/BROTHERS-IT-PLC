from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.models import OrganizerProfile, OrganizerStatus
from apps.accounts.permissions import IsAdmin
from apps.accounts.serializers import (
    AttendeeRegisterSerializer,
    LoginSerializer,
    OrganizerRegisterSerializer,
    ProfileUpdateSerializer,
    UserSerializer,
)
from apps.common.exceptions import ConflictError


def token_response(user, http_status: int = status.HTTP_200_OK) -> Response:
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "user": UserSerializer(user).data}, status=http_status)


class AuthThrottledMixin:
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class RegisterView(AuthThrottledMixin, generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = AttendeeRegisterSerializer

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return token_response(user, status.HTTP_201_CREATED)


class OrganizerRegisterView(AuthThrottledMixin, generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = OrganizerRegisterSerializer

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return token_response(user, status.HTTP_201_CREATED)


class LoginView(AuthThrottledMixin, APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return token_response(serializer.validated_data["user"])


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        request.auth.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def get_serializer_class(self):
        return ProfileUpdateSerializer if self.request.method in {"PUT", "PATCH"} else UserSerializer

    def update(self, request: Request, *args, **kwargs) -> Response:
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


class AdminOrganizerListView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = UserSerializer

    def get_queryset(self):
        return OrganizerProfile.objects.select_related("user").order_by("-created_at")

    def list(self, request: Request, *args, **kwargs) -> Response:
        queryset = self.filter_queryset(self.get_queryset())
        status_filter = request.query_params.get("status")
        if status_filter in OrganizerStatus.values:
            queryset = queryset.filter(status=status_filter)
        page = self.paginate_queryset(queryset)
        rows = [
            {
                "id": profile.id,
                "email": profile.user.email,
                "organization_name": profile.organization_name,
                "status": profile.status,
                "created_at": profile.created_at,
                "reviewed_at": profile.reviewed_at,
            }
            for profile in page
        ]
        return self.get_paginated_response(rows)


class AdminOrganizerReviewView(APIView):
    permission_classes = [IsAdmin]
    target_status: str = ""

    def post(self, request: Request, pk: int) -> Response:
        notes = str(request.data.get("notes", ""))[:2000]
        with transaction.atomic():
            profile = get_object_or_404(OrganizerProfile.objects.select_for_update(), pk=pk)
            if profile.status != OrganizerStatus.PENDING:
                raise ConflictError("Only pending organizer registrations can be reviewed.")
            profile.status = self.target_status
            profile.review_notes = notes
            profile.reviewed_by = request.user
            profile.reviewed_at = timezone.now()
            profile.save(update_fields=["status", "review_notes", "reviewed_by", "reviewed_at", "updated_at"])
        return Response({"id": profile.id, "status": profile.status})


class AdminOrganizerApproveView(AdminOrganizerReviewView):
    target_status = OrganizerStatus.APPROVED


class AdminOrganizerRejectView(AdminOrganizerReviewView):
    target_status = OrganizerStatus.REJECTED
