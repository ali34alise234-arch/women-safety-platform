from rest_framework import serializers
from .models import Incident

class IncidentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Incident
        fields = ["id", "description", "media", "status", "created_at"]
        extra_kwargs = {
            "media": {"required": False, "allow_blank": True, "allow_null": True},
        }

    def validate_description(self, value):
        if len(value) < 12:
            raise serializers.ValidationError("Describe the incident with more detail.")
        return value

    def validate_media(self, value):
        return value or None
