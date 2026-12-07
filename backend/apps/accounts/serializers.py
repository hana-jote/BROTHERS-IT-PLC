from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed

from apps.accounts.models import OrganizerProfile, OrganizerStatus, Role, User


class UserSerializer(serializers.ModelSerializer):
    organizer_status = serializers.SerializerMethodField()
    organization_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "phone",
            "role",
            "organizer_status",
            "organization_name",
        ]
        read_only_fields = ["id", "email", "role"]

    def _organizer_profile(self, obj: User) -> OrganizerProfile | None:
        return OrganizerProfile.objects.filter(user=obj).first() if obj.role == Role.ORGANIZER else None

    def get_organizer_status(self, obj: User) -> str | None:
        profile = self._organizer_profile(obj)
        return profile.status if profile else None

    def get_organization_name(self, obj: User) -> str | None:
        profile = self._organizer_profile(obj)
        return profile.organization_name if profile else None


class AttendeeRegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")

    def validate_email(self, value: str) -> str:
        normalized = value.lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate(self, attrs: dict) -> dict:
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data: dict) -> User:
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, role=Role.ATTENDEE, **validated_data)


class OrganizerRegisterSerializer(AttendeeRegisterSerializer):
    organization_name = serializers.CharField(max_length=160)

    def create(self, validated_data: dict) -> User:
        organization_name = validated_data.pop("organization_name")
        password = validated_data.pop("password")
        with transaction.atomic():
            user = User.objects.create_user(password=password, role=Role.ORGANIZER, **validated_data)
            OrganizerProfile.objects.create(
                user=user,
                organization_name=organization_name,
                status=OrganizerStatus.PENDING,
            )
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs: dict) -> dict:
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["email"].lower(),
            password=attrs["password"],
        )
        if user is None or not user.is_active:
            raise AuthenticationFailed("Invalid email or password.")
        attrs["user"] = user
        return attrs


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["first_name", "last_name", "phone"]
