from rest_framework import serializers
from .models import EmergencyContact

class EmergencyContactSerializer(serializers.ModelSerializer):
    contact_user_id = serializers.IntegerField(source="contact_user.id", read_only=True)
    location_sharing = serializers.SerializerMethodField()

    class Meta:
        model = EmergencyContact
        fields = [
            "id",
            "name",
            "phone",
            "email",
            "whatsapp",
            "contact_user_id",
            "location_sharing",
            "created_at",
            "updated_at",
        ]

    def get_location_sharing(self, obj):
        return bool(obj.contact_user and getattr(obj.contact_user, "location_permission", False))

    def validate_phone(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Phone number looks too short")
        return value

    def validate_whatsapp(self, value):
        if value and len(value) < 8:
            raise serializers.ValidationError("WhatsApp number looks too short")
        return value
