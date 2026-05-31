import logging
import math
from django.contrib.auth import get_user_model
from django.utils import timezone
from apps.contacts.models import EmergencyContact
from .models import AlertDelivery, EventLog, LiveLocation
from .services import AlertService

logger = logging.getLogger(__name__)
User = get_user_model()

class EmergencyMeshService:
    @staticmethod
    def calculate_distance(lat1, lon1, lat2, lon2):
        """Compute the Haversine distance between two GPS coordinates in kilometers."""
        if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
            return None

        earth_radius_km = 6371.0
        lat1_rad = math.radians(float(lat1))
        lon1_rad = math.radians(float(lon1))
        lat2_rad = math.radians(float(lat2))
        lon2_rad = math.radians(float(lon2))

        dlat = lat2_rad - lat1_rad
        dlon = lon2_rad - lon1_rad

        a = math.sin(dlat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2) ** 2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return earth_radius_km * c

    @staticmethod
    def build_maps_link(latitude, longitude):
        if latitude is None or longitude is None:
            return None
        return f"https://maps.google.com/?q={latitude},{longitude}"

    @staticmethod
    def _resolve_registered_user(contact):
        if contact.contact_user:
            return contact.contact_user

        if contact.email:
            match = User.objects.filter(email__iexact=contact.email).first()
            if match:
                return match

        if contact.phone:
            match = User.objects.filter(phone=contact.phone).first()
            if match:
                return match

        return None

    @staticmethod
    def _get_last_location_for_user(user):
        if not user:
            return None

        if not getattr(user, "location_permission", False) or not getattr(user, "online_status", False):
            return None

        if user.latitude is not None and user.longitude is not None:
            return float(user.latitude), float(user.longitude), user.last_location_update

        latest_location = LiveLocation.objects.filter(user=user).order_by("-timestamp").first()
        if latest_location:
            return float(latest_location.latitude), float(latest_location.longitude), latest_location.timestamp

        return None

    @staticmethod
    def get_nearby_contacts(user, latitude, longitude, max_distance_km=5.0):
        """Return emergency contacts that are registered on the platform and within the radius."""
        contacts = EmergencyContact.objects.filter(user=user)
        nearby_contacts = []

        for contact in contacts:
            platform_user = EmergencyMeshService._resolve_registered_user(contact)
            if platform_user and platform_user != contact.contact_user:
                contact.contact_user = platform_user
                contact.save(update_fields=["contact_user"])

            contact_location = EmergencyMeshService._get_last_location_for_user(platform_user)
            if not contact_location:
                continue

            contact_lat, contact_lon, last_seen = contact_location
            distance = EmergencyMeshService.calculate_distance(latitude, longitude, contact_lat, contact_lon)
            if distance is None or distance > max_distance_km:
                continue

            nearby_contacts.append(
                {
                    "contact_id": contact.id,
                    "contact": contact,
                    "distance": round(distance, 3),
                    "latitude": contact_lat,
                    "longitude": contact_lon,
                    "last_seen": last_seen,
                }
            )

        nearby_contacts.sort(key=lambda item: item["distance"])
        return nearby_contacts

    @staticmethod
    def send_nearby_alerts(
        user,
        alert,
        nearby_contacts,
        fallback_contacts=None,
        emailjs_sent=False,
        whatsapp_client_opened=False,
        local_emergency_contact=None,
    ):
        """Send alerts to nearby contacts first, with fallback to all emergency contacts."""
        if nearby_contacts:
            selected_contacts = [entry["contact"] for entry in nearby_contacts]
            alert_type = "nearby"
        else:
            selected_contacts = list(fallback_contacts or [])
            alert_type = "fallback"

        if not selected_contacts and not emailjs_sent and not whatsapp_client_opened and not local_emergency_contact:
            raise ValueError("No emergency contacts available to send alerts.")

        email_success = True if emailjs_sent else AlertService.send_email_alert(user, alert, selected_contacts)

        if whatsapp_client_opened:
            AlertService.log_event(user, "whatsapp_sent", "WhatsApp client opened by user (wa.me)")
            whatsapp_success = True
        elif local_emergency_contact:
            AlertService.log_event(user, "whatsapp_sent", "Local emergency contact provided by user")
            whatsapp_success = True
        else:
            whatsapp_success = AlertService.send_whatsapp_alert(user, alert, selected_contacts)

        status = "sent" if email_success or whatsapp_success else "failed"
        timestamp = timezone.now()

        for contact in selected_contacts:
            distance = None
            if nearby_contacts:
                match = next((item for item in nearby_contacts if item["contact_id"] == contact.id), None)
                distance = match["distance"] if match else None

            AlertDelivery.objects.create(
                alert=alert,
                sender_user=user,
                receiver_user=contact.contact_user,
                contact_name=contact.name,
                contact_phone=contact.phone,
                contact_email=contact.email,
                contact_whatsapp=contact.whatsapp,
                distance=distance,
                location=alert.location_link or alert.location or EmergencyMeshService.build_maps_link(alert.latitude, alert.longitude),
                alert_type=alert_type,
                status=status,
                timestamp=timestamp,
            )

        event_type = "nearby_alert_sent" if alert_type == "nearby" else "fallback_alert_sent"
        EventLog.objects.create(
            user=user,
            event_type=event_type,
            detail=(
                f"{alert_type.capitalize()} alert delivered to {len(selected_contacts)} contacts. "
                f"Nearby contact count: {len(nearby_contacts)}"
            ),
            timestamp=timestamp,
        )

        if not email_success and not whatsapp_success:
            logger.warning("Emergency mesh alert dispatch failed for alert %s", alert.id)

        return email_success, whatsapp_success
