from django.db import models
from django.utils import timezone
from django.conf import settings

class Alert(models.Model):
    STATUS_CHOICES = [
        ("sent", "Sent"),
        ("pending", "Pending"),
        ("failed", "Failed"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alerts")
    receiver_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="received_alerts")
    distance = models.DecimalField(max_digits=7, decimal_places=3, blank=True, null=True)
    ALERT_TYPE_CHOICES = [
        ("sos_triggered", "SOS Triggered"),
        ("sos_nearby", "SOS Nearby"),
        ("sos_fallback", "SOS Fallback"),
    ]
    alert_type = models.CharField(max_length=50, choices=ALERT_TYPE_CHOICES, default="sos_triggered")
    location = models.CharField(max_length=512, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    location_link = models.URLField(blank=True, null=True)
    map_url = models.URLField(blank=True, null=True)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Alert #{self.id} {self.status}" 

class EventLog(models.Model):
    EVENT_TYPES = [
        ("sos_triggered", "SOS Triggered"),
        ("email_sent", "Email Sent"),
        ("email_failed", "Email Failed"),
        ("whatsapp_sent", "WhatsApp Sent"),
        ("whatsapp_failed", "WhatsApp Failed"),
        ("incident_reported", "Incident Reported"),
        ("nearby_alert_sent", "Nearby Alert Sent"),
        ("fallback_alert_sent", "Fallback Alert Sent"),
    ]

    event_type = models.CharField(max_length=64, choices=EVENT_TYPES)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    detail = models.TextField(blank=True)
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-timestamp"]


class AlertDelivery(models.Model):
    ALERT_TYPES = [
        ("nearby", "Nearby"),
        ("fallback", "Fallback"),
    ]

    alert = models.ForeignKey(Alert, on_delete=models.CASCADE, related_name="deliveries")
    sender_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sent_alert_deliveries",
    )
    receiver_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="received_alert_deliveries",
    )
    contact_name = models.CharField(max_length=120)
    contact_phone = models.CharField(max_length=32, blank=True, null=True)
    contact_email = models.EmailField(blank=True, null=True)
    contact_whatsapp = models.CharField(max_length=32, blank=True, null=True)
    distance = models.DecimalField(max_digits=7, decimal_places=3, blank=True, null=True)
    location = models.CharField(max_length=512, blank=True, null=True)
    alert_type = models.CharField(max_length=32, choices=ALERT_TYPES, default="nearby")
    status = models.CharField(max_length=20, choices=Alert.STATUS_CHOICES, default="pending")
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"AlertDelivery #{self.id} {self.alert_type} {self.status}"


class LiveLocation(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="live_locations")
    latitude = models.DecimalField(max_digits=10, decimal_places=7)
    longitude = models.DecimalField(max_digits=10, decimal_places=7)
    accuracy = models.FloatField(blank=True, null=True)
    is_emergency = models.BooleanField(default=False)
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"LiveLocation {self.user} @ {self.latitude},{self.longitude} ({self.timestamp.isoformat()})"


class OfflineAlert(models.Model):
    STATUS_CHOICES = [
        ("queued", "Queued"),
        ("synced", "Synced"),
        ("failed", "Failed"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="offline_alerts")
    payload = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="queued")
    source = models.CharField(max_length=32, default="client")
    created_at = models.DateTimeField(default=timezone.now)
    synced_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"OfflineAlert #{self.id} {self.status}"


class MeshPeer(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="mesh_peers")
    peer_id = models.CharField(max_length=128, unique=True)
    latitude = models.DecimalField(max_digits=10, decimal_places=7, blank=True, null=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=7, blank=True, null=True)
    last_seen = models.DateTimeField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    # Additional device metadata for real peer discovery
    device_name = models.CharField(max_length=256, blank=True, null=True)
    device_type = models.CharField(max_length=128, blank=True, null=True)
    battery_level = models.IntegerField(blank=True, null=True)
    signal_strength = models.IntegerField(blank=True, null=True)
    websocket_channel = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        ordering = ["-last_seen"]

    def __str__(self):
        return f"MeshPeer {self.peer_id} ({self.user})"


class MeshSignal(models.Model):
    ACTION_CHOICES = [
        ("announce", "Announce"),
        ("offer", "Offer"),
        ("answer", "Answer"),
        ("candidate", "Candidate"),
        ("emergency-packet", "Emergency Packet"),
    ]

    sender_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="mesh_signals_sent")
    receiver_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="mesh_signals_received")
    sender_peer_id = models.CharField(max_length=128)
    receiver_peer_id = models.CharField(max_length=128, blank=True, null=True)
    action = models.CharField(max_length=32, choices=ACTION_CHOICES)
    payload = models.JSONField(default=dict, blank=True)
    consumed = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"MeshSignal {self.action} {self.sender_peer_id}->{self.receiver_peer_id or 'broadcast'}"
