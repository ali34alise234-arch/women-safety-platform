from django.db import migrations, models
import django.db.models.deletion
from django.utils import timezone

class Migration(migrations.Migration):

    dependencies = [
        ("alerts", "0004_alert_alert_type_alert_distance_alert_receiver_user_and_more"),
    ]

    operations = [
        migrations.CreateModel(
            name="OfflineAlert",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("payload", models.JSONField(blank=True, default=dict)),
                ("status", models.CharField(choices=[("queued", "Queued"), ("synced", "Synced"), ("failed", "Failed")], default="queued", max_length=20)),
                ("source", models.CharField(default="client", max_length=32)),
                ("created_at", models.DateTimeField(default=timezone.now)),
                ("synced_at", models.DateTimeField(blank=True, null=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="offline_alerts", to="accounts.User")),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="MeshPeer",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("peer_id", models.CharField(max_length=128, unique=True)),
                ("latitude", models.DecimalField(blank=True, null=True, max_digits=10, decimal_places=7)),
                ("longitude", models.DecimalField(blank=True, null=True, max_digits=10, decimal_places=7)),
                ("last_seen", models.DateTimeField(default=timezone.now)),
                ("is_active", models.BooleanField(default=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="mesh_peers", to="accounts.User")),
            ],
            options={"ordering": ["-last_seen"]},
        ),
        migrations.CreateModel(
            name="MeshSignal",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("sender_peer_id", models.CharField(max_length=128)),
                ("receiver_peer_id", models.CharField(blank=True, null=True, max_length=128)),
                ("action", models.CharField(choices=[("announce", "Announce"), ("offer", "Offer"), ("answer", "Answer"), ("candidate", "Candidate"), ("emergency-packet", "Emergency Packet")], max_length=32)),
                ("payload", models.JSONField(blank=True, default=dict)),
                ("consumed", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(default=timezone.now)),
                ("receiver_user", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="mesh_signals_received", to="accounts.User")),
                ("sender_user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="mesh_signals_sent", to="accounts.user")),
            ],
            options={"ordering": ["created_at"]},
        ),
    ]
