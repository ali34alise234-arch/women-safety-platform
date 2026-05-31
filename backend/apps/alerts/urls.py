from django.urls import path
from .views import (
    UserAlertListView,
    SOSTriggerView,
    VoiceTriggerView,
    SendSOSEmailView,
    EmailTestView,
    WhatsAppTestView,
    DeliveryLogsView,
    LiveLocationView,
    LiveLocationLatestForUser,
)

urlpatterns = [
    path("", UserAlertListView.as_view(), name="alerts-list"),
    path("sos/", SOSTriggerView.as_view(), name="alerts-sos"),
    path("voice/", VoiceTriggerView.as_view(), name="alerts-voice"),
    path("send-email/", SendSOSEmailView.as_view(), name="alerts-send-email"),
    path("test/email/", EmailTestView.as_view(), name="alerts-test-email"),
    path("test/whatsapp/", WhatsAppTestView.as_view(), name="alerts-test-whatsapp"),
    path("test/logs/", DeliveryLogsView.as_view(), name="alerts-test-logs"),
    path("location/", LiveLocationView.as_view(), name="alerts-location"),
    path("save-location/", LiveLocationView.as_view(), name="alerts-save-location"),
    path("get-location/", LiveLocationView.as_view(), name="alerts-get-location"),
    path("location/latest/", LiveLocationView.as_view(), name="alerts-location-latest"),
    path("location/user/<int:user_id>/", LiveLocationLatestForUser.as_view(), name="alerts-location-user-latest"),
]
