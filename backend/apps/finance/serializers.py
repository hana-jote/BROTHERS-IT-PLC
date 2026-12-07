from rest_framework import serializers

from apps.finance.models import PayoutAccount, PayoutRequest, PlatformSettings


class PayoutAccountSerializer(serializers.ModelSerializer):
    account_number = serializers.CharField(write_only=True, min_length=6, max_length=32)

    class Meta:
        model = PayoutAccount
        fields = ["id", "bank_name", "account_name", "account_number", "account_number_last4", "is_active", "created_at"]
        read_only_fields = ["id", "account_number_last4", "is_active", "created_at"]

    def validate_account_number(self, value: str) -> str:
        if not value.isdigit():
            raise serializers.ValidationError("Account number must contain digits only.")
        return value

    def create(self, validated_data: dict) -> PayoutAccount:
        account_number = validated_data.pop("account_number")
        return PayoutAccount.objects.create(account_number_last4=account_number[-4:], **validated_data)


class PayoutRequestSerializer(serializers.ModelSerializer):
    payout_account_id = serializers.IntegerField(read_only=True)
    organization_name = serializers.CharField(source="organizer.organization_name", read_only=True)

    class Meta:
        model = PayoutRequest
        fields = [
            "id",
            "organization_name",
            "payout_account_id",
            "amount_minor",
            "status",
            "admin_notes",
            "requested_at",
            "reviewed_at",
        ]


class PayoutCreateSerializer(serializers.Serializer):
    payout_account_id = serializers.IntegerField(min_value=1)
    amount_minor = serializers.IntegerField(min_value=1)


class PayoutReviewSerializer(serializers.Serializer):
    notes = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")


class PlatformSettingsSerializer(serializers.ModelSerializer):
    fee_basis_points = serializers.IntegerField(min_value=0, max_value=10_000)

    class Meta:
        model = PlatformSettings
        fields = ["fee_basis_points", "updated_at"]
        read_only_fields = ["updated_at"]
