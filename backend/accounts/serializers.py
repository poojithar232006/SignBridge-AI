from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import User, UserRole


class UserSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source="full_name", required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "role", "fullName")
        read_only_fields = ("id", "username", "email", "role")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    fullName = serializers.CharField(source="full_name", required=False, allow_blank=True)
    role = serializers.ChoiceField(
        choices=UserRole.choices, default=UserRole.STUDENT, required=False
    )

    class Meta:
        model = User
        fields = ("username", "email", "password", "role", "fullName")

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        # Public registration always creates standard student/user accounts.
        # Elevated administrator roles must be provisioned via Django createsuperuser or admin panel.
        validated_data.pop("role", None)
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=password,
            role=UserRole.STUDENT,
            full_name=validated_data.get("full_name", ""),
        )
        return user
