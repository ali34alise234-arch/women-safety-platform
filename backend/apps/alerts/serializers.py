from rest_framework import serializers
from .models import Alert, AlertDelivery, LiveLocation, OfflineAlert, MeshSignal

class AlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = Alert
        fields = ["id", "user", "receiver_user", "distance", "alert_type", "location", "latitude", "longitude", "location_link", "map_url", "message", "status", "metadata", "created_at"]

class SOSTriggerSerializer(serializers.Serializer):
    location = serializers.CharField(max_length=512, required=False, allow_blank=True)
    latitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False)
    longitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False)
    map_url = serializers.URLField(required=False, allow_blank=True)
    location_link = serializers.URLField(required=False, allow_blank=True)
    photo_url = serializers.URLField(required=False, allow_blank=True, allow_null=True)
    emailjs_sent = serializers.BooleanField(required=False, default=False)
    whatsapp_client_opened = serializers.BooleanField(required=False, default=False)
    message = serializers.CharField(max_length=1024)
    capture_image = serializers.BooleanField(default=False)
    local_emergency_contact = serializers.CharField(required=False, allow_blank=True)
    contact_id = serializers.IntegerField(required=False, allow_null=True)
    broadcast_all = serializers.BooleanField(required=False, default=True)

    def validate(self, attrs):
        latitude = attrs.get("latitude")
        longitude = attrs.get("longitude")
        location = attrs.get("location")

        if not location and (latitude is None or longitude is None):
            raise serializers.ValidationError("Location or latitude/longitude must be provided.")
        if (latitude is None) != (longitude is None):
            raise serializers.ValidationError("Both latitude and longitude must be provided together.")
        return attrs

    def validate_location(self, value):
        if value is None or value == "":
            return value
        return value


class SendSOSEmailSerializer(serializers.Serializer):
    """Serializer for sending SOS alert emails to emergency contacts."""
    alert_id = serializers.IntegerField(required=False, allow_null=True)
    location = serializers.CharField(max_length=512, required=False, allow_blank=True)
    latitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    longitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    location_link = serializers.URLField(required=False, allow_blank=True)
    map_url = serializers.URLField(required=False, allow_blank=True)
    message = serializers.CharField(max_length=1024, required=False, allow_blank=True)
    photo_url = serializers.URLField(required=False, allow_blank=True, allow_null=True)


class AlertDeliverySerializer(serializers.ModelSerializer):
    class Meta:
        model = AlertDelivery
        fields = [
            "id",
            "alert",
            "sender_user",
            "receiver_user",
            "contact_name",
            "contact_phone",
            "contact_email",
            "contact_whatsapp",
            "distance",
            "location",
            "alert_type",
            "status",
            "timestamp",
        ]


class LiveLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = LiveLocation
        fields = ("id", "latitude", "longitude", "accuracy", "is_emergency", "timestamp")


class SyncPayloadSerializer(serializers.Serializer):
    offline_alerts = serializers.ListField(child=serializers.DictField(), required=False)
    user_profile = serializers.DictField(required=False)
    contacts = serializers.ListField(child=serializers.DictField(), required=False)
    settings = serializers.DictField(required=False)
    theme = serializers.CharField(required=False, allow_blank=True)


class OfflineAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfflineAlert
        fields = ["id", "payload", "status", "source", "created_at", "synced_at"]


class MeshSignalSerializer(serializers.ModelSerializer):
    class Meta:
        model = MeshSignal
        fields = ["id", "sender_peer_id", "receiver_peer_id", "action", "payload", "created_at"]
