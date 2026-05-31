from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Alert, EventLog, LiveLocation, OfflineAlert, MeshPeer, MeshSignal
from .serializers import (
    AlertSerializer,
    SOSTriggerSerializer,
    SendSOSEmailSerializer,
    LiveLocationSerializer,
    SyncPayloadSerializer,
    OfflineAlertSerializer,
    MeshSignalSerializer,
)
from .services import AlertService
from services.emergency_mesh_service import EmergencyMeshService
from . import mesh_service
import logging
from apps.contacts.models import EmergencyContact
from common.utils import send_system_email
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)

class UserAlertListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AlertSerializer

    def get_queryset(self):
        return Alert.objects.filter(user=self.request.user)

def _dispatch_sos(user, validated_data):
    latitude = validated_data.get("latitude")
    longitude = validated_data.get("longitude")
    location = validated_data.get("location")
    if not location and latitude is not None and longitude is not None:
        location = f"{latitude}, {longitude}"

    map_url = validated_data.get("map_url")
    location_link = validated_data.get("location_link")
    if not location_link:
        location_link = (
            f"https://maps.google.com/?q={latitude},{longitude}" if latitude is not None and longitude is not None else None
        )
    alert = AlertService.create_alert(
        user,
        {
            "location": location,
            "latitude": latitude,
            "longitude": longitude,
            "map_url": map_url,
            "location_link": location_link,
            "message": validated_data["message"],
            "metadata": {
                "capture_image": validated_data.get("capture_image", False),
                "photo_url": validated_data.get("photo_url", ""),
            },
        },
    )

    contacts = list(AlertService.get_saved_emergency_contacts(user))
    selected_contact = None
    # If a specific contact_id was supplied, use that exact contact for server-side sends
    contact_id = validated_data.get("contact_id")
    broadcast_all = validated_data.get("broadcast_all", True)
    print("Current User:", getattr(user, 'id', None), getattr(user, 'email', None))
    if contact_id:
        try:
            selected_contact = EmergencyContact.objects.get(id=contact_id, user=user)
            print("Selected Contact ID:", contact_id)
            print("Selected Contact Name:", selected_contact.name)
            print("Selected Contact Number:", selected_contact.whatsapp or selected_contact.phone)
            contacts = [selected_contact]
        except EmergencyContact.DoesNotExist:
            alert.status = "failed"
            alert.save(update_fields=["status"])
            raise ValueError("Selected contact not found or does not belong to user.")
    emailjs_sent = validated_data.get("emailjs_sent", False)
    whatsapp_client_opened = bool(validated_data.get("whatsapp_client_opened", False))
    local_emergency_contact = validated_data.get("local_emergency_contact", "")
    has_local_contact = bool(local_emergency_contact)

    if not contacts and not emailjs_sent and not whatsapp_client_opened and not has_local_contact:
        alert.status = "failed"
        alert.save(update_fields=["status"])
        raise ValueError("No emergency contacts configured. Add emergency contacts before sending SOS.")

    # If a specific contact_id was provided, send only to that contact
    if contact_id:
        try:
            selected_contact = EmergencyContact.objects.get(id=contact_id, user=user)
            contacts = [selected_contact]
        except EmergencyContact.DoesNotExist:
            alert.status = "failed"
            alert.save(update_fields=["status"])
            raise ValueError("Selected contact not found or does not belong to user.")

    # If broadcast_all is True (default), send to all saved contacts. Otherwise, fall back to mesh behavior.
    if broadcast_all:
        # Respect frontend flags: if frontend already sent EmailJS emails, skip server-side SMTP send
        if emailjs_sent:
            logger.info("EmailJS flag detected; skipping server-side email send for user %s.", user.pk)
            email_success = True
        else:
            email_success = AlertService.send_email_alert(user=user, alert=alert, contacts=contacts)

        # If user opened WhatsApp client on frontend, consider that a successful delivery initiation
        if whatsapp_client_opened:
            logger.info("WhatsApp client opened on frontend; marking whatsapp_success=True for user %s.", user.pk)
            whatsapp_success = True
        else:
            whatsapp_success = AlertService.send_whatsapp_alert(user=user, alert=alert, contacts=contacts)
    else:
        # preserve legacy mesh behavior when broadcast_all is explicitly disabled
        nearby_contacts = EmergencyMeshService.get_nearby_contacts(user, latitude, longitude)
        email_success, whatsapp_success = EmergencyMeshService.send_nearby_alerts(
            user=user,
            alert=alert,
            nearby_contacts=nearby_contacts,
            fallback_contacts=contacts,
            emailjs_sent=emailjs_sent,
            whatsapp_client_opened=whatsapp_client_opened,
            local_emergency_contact=local_emergency_contact,
        )

    if email_success or whatsapp_success:
        alert.status = "sent"
    else:
        alert.status = "failed"
    alert.save(update_fields=["status"])

    return alert, email_success, whatsapp_success, selected_contact

class SOSTriggerView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = SOSTriggerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            alert, email_success, whatsapp_success, selected_contact = _dispatch_sos(request.user, serializer.validated_data)
            response_data = {
                "success": True,
                "alert": AlertSerializer(alert).data,
                "email_sent": email_success,
                "whatsapp_sent": whatsapp_success,
                "failure_details": {
                    "email": None if email_success else "Email failed or SMTP configuration is missing.",
                    "whatsapp": None if whatsapp_success else "WhatsApp failed or Twilio configuration is missing.",
                },
            }
            if selected_contact:
                response_data["contact"] = selected_contact.name
                response_data["number"] = selected_contact.whatsapp or selected_contact.phone
            return Response(response_data, status=status.HTTP_201_CREATED)
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

class VoiceTriggerView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = SOSTriggerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            alert, email_success, whatsapp_success, selected_contact = _dispatch_sos(request.user, serializer.validated_data)
            response_data = {
                "success": True,
                "alert": AlertSerializer(alert).data,
                "email_sent": email_success,
                "whatsapp_sent": whatsapp_success,
                "failure_details": {
                    "email": None if email_success else "Email failed or SMTP configuration is missing.",
                    "whatsapp": None if whatsapp_success else "WhatsApp failed or Twilio configuration is missing.",
                },
            }
            if selected_contact:
                response_data["contact"] = selected_contact.name
                response_data["number"] = selected_contact.whatsapp or selected_contact.phone
            return Response(response_data, status=status.HTTP_201_CREATED)
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class SendSOSEmailView(APIView):
    """Dedicated endpoint for sending SOS alert emails to emergency contacts."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = SendSOSEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            location_link = serializer.validated_data.get("location_link") or serializer.validated_data.get("map_url")
            message = serializer.validated_data.get("message", "Emergency SOS Alert")
            photo_url = serializer.validated_data.get("photo_url")

            # Get emergency contacts
            contacts = AlertService.get_saved_emergency_contacts(request.user)
            recipients = [contact.email for contact in contacts if contact.email]

            if not recipients:
                return Response(
                    {
                        "ok": False,
                        "error": "No emergency contacts configured",
                        "details": "Please add emergency contacts before sending SOS alerts"
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # If frontend already sent emails via EmailJS, respect that and skip server-side SMTP send
            if emailjs_sent:
                logger.info("Frontend reported EmailJS delivery for user %s; skipping server-side SMTP send.", request.user.pk)
                AlertService.log_event(request.user, "email_sent", f"EmailJS reported sent to {len(recipients)} contacts")
                return Response(
                    {
                        "ok": True,
                        "message": "Emergency emails handled by frontend EmailJS",
                        "recipients_count": len(recipients),
                        "recipients": recipients,
                        "emailjs": True,
                    },
                    status=status.HTTP_200_OK,
                )

            # Send HTML-formatted email alert via server-side SMTP
            email_sent = AlertService.send_email_alert_html(
                user=request.user,
                location_link=location_link,
                message=message,
                recipients=recipients,
                photo_url=photo_url
            )

            # Log event
            if email_sent:
                AlertService.log_event(
                    request.user,
                    "email_sent",
                    f"SOS email delivered to {len(recipients)} emergency contacts"
                )
                return Response(
                    {
                        "ok": True,
                        "message": "Emergency email alerts sent successfully",
                        "recipients_count": len(recipients),
                        "recipients": recipients
                    },
                    status=status.HTTP_200_OK,
                )
            else:
                AlertService.log_event(
                    request.user,
                    "email_failed",
                    f"Failed to send SOS email to {len(recipients)} contacts"
                )
                return Response(
                    {
                        "ok": False,
                        "error": "Unable to send emergency emails",
                        "details": "Email service is not properly configured. Please check SMTP settings."
                    },
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        except Exception as exc:
            logger.exception("Error in SendSOSEmailView: %s", exc)
            AlertService.log_event(request.user, "email_failed", f"Exception: {str(exc)}")
            return Response(
                {
                    "ok": False,
                    "error": str(exc),
                    "details": "An unexpected error occurred while sending emergency emails"
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class EmailTestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        to = request.data.get("to")
        subject = request.data.get("subject") or "Test Emergency Email"
        message = request.data.get("message") or (
            f"This is a test email from {request.user.name or request.user.email} sent at {timezone.now().isoformat()}"
        )

        contacts = AlertService.get_user_contacts(request.user)
        recipients = []
        if to:
            recipients = [to]
        else:
            recipients = [c.email for c in contacts if c.email]
            if not recipients:
                recipients = [request.user.email]

        try:
            send_system_email(subject, message, recipients)
            return Response({"ok": True, "sent_to": recipients}, status=status.HTTP_200_OK)
        except Exception as exc:
            return Response({"ok": False, "error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class WhatsAppTestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        numbers = request.data.get("numbers") or []
        body = request.data.get("message") or (
            "🚨 EMERGENCY ALERT!\n\n"
            f"{request.user.name or 'A user'} may be in danger.\n\n"
            f"📞 Phone: {getattr(request.user, 'phone', 'N/A')}\n\n"
            f"Time: {timezone.now().isoformat()}\n"
        )

        if not numbers:
            contacts = AlertService.get_saved_emergency_contacts(request.user)
            numbers = [c.whatsapp or c.phone for c in contacts if (c.whatsapp or c.phone)]

        if not numbers:
            return Response({"ok": False, "error": "No phone numbers found for test."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            sent = AlertService.send_whatsapp_message_raw(request.user, body, numbers)
            return Response({"ok": bool(sent), "attempted": len(numbers)}, status=status.HTTP_200_OK if sent else status.HTTP_500_INTERNAL_SERVER_ERROR)
        except Exception as exc:
            return Response({"ok": False, "error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DeliveryLogsView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = None

    def get(self, request):
        logs = EventLog.objects.filter(user=request.user).order_by("-timestamp")[:50]
        data = [{"event_type": l.event_type, "detail": l.detail, "timestamp": l.timestamp} for l in logs]
        return Response({"logs": data}, status=status.HTTP_200_OK)


class LiveLocationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        # Accept live location updates from clients
        serializer = LiveLocationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        loc = serializer.save(user=request.user)

        request.user.latitude = loc.latitude
        request.user.longitude = loc.longitude
        request.user.last_location_update = loc.timestamp
        request.user.location_permission = True
        request.user.online_status = True
        request.user.save(update_fields=["latitude", "longitude", "last_location_update", "location_permission", "online_status"])

        return Response(LiveLocationSerializer(loc).data, status=status.HTTP_201_CREATED)

    def get(self, request):
        # return the latest location for the authenticated user
        loc = LiveLocation.objects.filter(user=request.user).order_by("-timestamp").first()
        if not loc:
            return Response({"detail": "no location"}, status=status.HTTP_404_NOT_FOUND)
        return Response(LiveLocationSerializer(loc).data, status=status.HTTP_200_OK)


class LiveLocationLatestForUser(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, user_id):
        # return latest location for a specific user id (for contacts)
        loc = LiveLocation.objects.filter(user__id=user_id).order_by("-timestamp").first()
        if not loc:
            return Response({"detail": "no location"}, status=status.HTTP_404_NOT_FOUND)
        return Response(LiveLocationSerializer(loc).data, status=status.HTTP_200_OK)


class SyncView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = SyncPayloadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        results = []
        offline_alerts = serializer.validated_data.get("offline_alerts", [])
        for packet in offline_alerts:
            # deduplicate by client-provided packet id when available
            local_pid = packet.get("_packet_id")
            if local_pid:
                existing = OfflineAlert.objects.filter(user=request.user, payload__contains={"_packet_id": local_pid}).first()
                if existing:
                    results.append({"packet": packet, "status": existing.status, "skipped": True, "offline_alert_id": existing.id})
                    continue

            offline_alert = OfflineAlert.objects.create(user=request.user, payload=packet, status="queued")

            try:
                alert_data = {
                    "location": packet.get("location") or packet.get("map_url") or "Offline location",
                    "latitude": packet.get("latitude"),
                    "longitude": packet.get("longitude"),
                    "map_url": packet.get("map_url"),
                    "location_link": packet.get("location_link"),
                    "message": packet.get("message", "Emergency detected"),
                    "broadcast_all": packet.get("broadcast_all", True),
                }
                alert, email_success, whatsapp_success, _ = _dispatch_sos(request.user, alert_data)
                offline_alert.status = "synced" if email_success or whatsapp_success else "failed"
                offline_alert.synced_at = timezone.now()
                offline_alert.save(update_fields=["status", "synced_at"])
                results.append({"packet": packet, "status": offline_alert.status, "alert_id": alert.id})
            except Exception as exc:
                offline_alert.status = "failed"
                offline_alert.synced_at = timezone.now()
                offline_alert.save(update_fields=["status", "synced_at"])
                results.append({"packet": packet, "status": "failed", "error": str(exc)})

        return Response({"synced": True, "results": results}, status=status.HTTP_200_OK)


class OfflineAlertsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        packet = request.data.get("packet") or request.data
        if not packet or not packet.get("message"):
            return Response({"detail": "Missing emergency packet."}, status=status.HTTP_400_BAD_REQUEST)
        # deduplicate by client-provided packet id when available
        local_pid = packet.get("_packet_id")
        if local_pid:
            existing = OfflineAlert.objects.filter(user=request.user, payload__contains={"_packet_id": local_pid}).first()
            if existing:
                return Response({"queued": False, "reason": "duplicate", "offline_alert_id": existing.id}, status=status.HTTP_200_OK)

        offline_alert = OfflineAlert.objects.create(user=request.user, payload=packet, status="queued")
        EventLog.objects.create(user=request.user, event_type="sos_triggered", detail="Offline SOS packet queued")
        return Response({"queued": True, "offline_alert_id": offline_alert.id}, status=status.HTTP_201_CREATED)

    def get(self, request):
        alerts = OfflineAlert.objects.filter(user=request.user).order_by("-created_at")[:50]
        serialized = [OfflineAlertSerializer(alert).data for alert in alerts]
        return Response({"offline_alerts": serialized}, status=status.HTTP_200_OK)


class MeshSignalingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        action = request.query_params.get("action", "discover")
        peer_id = request.query_params.get("peer_id")
        latitude = request.query_params.get("latitude")
        longitude = request.query_params.get("longitude")
        logger = logging.getLogger("apps.alerts.views")

        if action == "poll" and peer_id:
            signals = MeshSignal.objects.filter(receiver_peer_id=peer_id, consumed=False).order_by("created_at")
            data = MeshSignalSerializer(signals, many=True).data
            signals.update(consumed=True)
            return Response({"signals": data}, status=status.HTTP_200_OK)

        if action == "discover" and peer_id:
            current_lat = None
            current_lon = None
            if latitude is not None and longitude is not None:
                try:
                    current_lat = float(latitude)
                    current_lon = float(longitude)
                except Exception:
                    return Response({"detail": "Invalid coordinates."}, status=status.HTTP_400_BAD_REQUEST)

            if current_lat is not None and current_lon is not None:
                logger.debug(f"Scan started by peer={peer_id} at {current_lat},{current_lon}")
                peers = mesh_service.get_active_peers(latitude=current_lat, longitude=current_lon, max_distance_km=5.0)
            else:
                logger.debug(f"Scan started by peer={peer_id} without coordinates")
                peers = mesh_service.get_active_peers()

            nearby = []
            for peer in peers:
                if peer.peer_id == peer_id:
                    continue
                nearby.append({
                    "peer_id": peer.peer_id,
                    "device_name": peer.device_name,
                    "device_type": peer.device_type,
                    "battery_level": peer.battery_level,
                    "signal_strength": peer.signal_strength,
                    "distance": EmergencyMeshService.calculate_distance(current_lat, current_lon, peer.latitude, peer.longitude) if (current_lat is not None and current_lon is not None and peer.latitude is not None and peer.longitude is not None) else None,
                    "latitude": float(peer.latitude) if peer.latitude is not None else None,
                    "longitude": float(peer.longitude) if peer.longitude is not None else None,
                    "last_seen": peer.last_seen,
                })
            logger.debug(f"Scan discovered {len(nearby)} peers for requester {peer_id}")
            return Response({"peers": nearby}, status=status.HTTP_200_OK)

        return Response({"detail": "Missing query parameters."}, status=status.HTTP_400_BAD_REQUEST)

    def post(self, request):
        action = request.data.get("action")
        sender_peer_id = request.data.get("sender_peer_id")
        receiver_peer_id = request.data.get("receiver_peer_id")
        payload = request.data.get("payload", {})

        if not action or not sender_peer_id:
            return Response({"detail": "Missing mesh signal details."}, status=status.HTTP_400_BAD_REQUEST)

        receiver_user = None
        if receiver_peer_id:
            peer = MeshPeer.objects.filter(peer_id=receiver_peer_id).first()
            receiver_user = peer.user if peer else None

        MeshSignal.objects.create(
            sender_user=request.user,
            receiver_user=receiver_user,
            sender_peer_id=sender_peer_id,
            receiver_peer_id=receiver_peer_id,
            action=action,
            payload=payload,
        )

        if action == "announce" and payload.get("peer_id"):
            try:
                mesh_service.register_peer(
                    payload.get("peer_id"),
                    user=request.user if request.user and request.user.is_authenticated else None,
                    device_name=payload.get("device_name"),
                    device_type=payload.get("device_type"),
                    battery_level=payload.get("battery_level"),
                    signal_strength=payload.get("signal_strength"),
                    websocket_channel=None,
                    latitude=payload.get("location", {}).get("latitude"),
                    longitude=payload.get("location", {}).get("longitude"),
                )
                logger = logging.getLogger("apps.alerts.views")
                logger.debug(f"Peer announce (REST) registered: {payload.get('peer_id')}")
            except Exception:
                logger.exception("Failed to register peer via announce endpoint")

        return Response({"ok": True}, status=status.HTTP_201_CREATED)
