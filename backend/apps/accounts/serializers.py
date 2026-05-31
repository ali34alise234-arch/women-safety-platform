import re
from django.contrib.auth import authenticate
from rest_framework import serializers
from .models import User

PHONE_PATTERN = re.compile(r"\D+")

def normalize_phone(value):
    if value is None:
        return value
    return PHONE_PATTERN.sub("", str(value)).strip()

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["name", "email", "phone", "password"]
        extra_kwargs = {
            "email": {"validators": []},
        }

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("Email already exists")
        return normalized

    def validate_phone(self, value):
        normalized = normalize_phone(value)
        if not normalized:
            raise serializers.ValidationError("Phone number is required.")
        if User.objects.filter(phone=normalized).exists():
            raise serializers.ValidationError("Phone number already exists")
        return normalized

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        user.is_active = True
        user.is_verified = True
        user.save()
        return user

class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        identifier = attrs.get("identifier", "")
        password = attrs.get("password", "")
        identifier = str(identifier).strip()
        password = str(password).strip()
        if not identifier or not password:
            raise serializers.ValidationError("Identifier and password are required.")
        if "@" in identifier:
            identifier = identifier.lower()
        else:
            identifier = normalize_phone(identifier)
            if not identifier:
                raise serializers.ValidationError("Invalid phone number format.")
        user = authenticate(request=self.context.get("request"), username=identifier, password=password)
        if not user:
            raise serializers.ValidationError("Invalid credentials")
        attrs["user"] = user
        return attrs

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "theme",
            "is_verified",
            "latitude",
            "longitude",
            "last_location_update",
            "location_permission",
            "online_status",
            "created_at",
        ]

class ThemeSerializer(serializers.Serializer):
    theme = serializers.ChoiceField(choices=[("light", "Light"), ("dark", "Dark")])
