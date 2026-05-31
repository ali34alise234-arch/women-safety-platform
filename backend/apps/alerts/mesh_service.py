import logging
from django.utils import timezone
from datetime import timedelta
from .models import MeshPeer
from apps.alerts.emergency_mesh_service import EmergencyMeshService

logger = logging.getLogger(__name__)

# Heartbeat timeout (seconds) - peers inactive longer than this are considered offline
HEARTBEAT_TIMEOUT_SECONDS = 15


def register_peer(peer_id, user=None, device_name=None, device_type=None, battery_level=None, signal_strength=None, websocket_channel=None, latitude=None, longitude=None):
    """Register or update a peer as active."""
    try:
        defaults = {
            "user": user,
            "last_seen": timezone.now(),
            "is_active": True,
            "device_name": device_name,
            "device_type": device_type,
            "battery_level": int(battery_level) if battery_level is not None else None,
            "signal_strength": int(signal_strength) if signal_strength is not None else None,
            "websocket_channel": websocket_channel,
        }
        if latitude is not None:
            defaults["latitude"] = latitude
        if longitude is not None:
            defaults["longitude"] = longitude
        peer, created = MeshPeer.objects.update_or_create(peer_id=peer_id, defaults=defaults)
        logger.debug(f"Peer registered: {peer_id} created={created}")
        return peer
    except Exception:
        logger.exception("Failed to register peer %s", peer_id)
        return None


def update_heartbeat(peer_id, **kwargs):
    """Update heartbeat fields for an existing peer."""
    try:
        update_fields = {}
        if "latitude" in kwargs and kwargs["latitude"] is not None:
            update_fields["latitude"] = kwargs["latitude"]
        if "longitude" in kwargs and kwargs["longitude"] is not None:
            update_fields["longitude"] = kwargs["longitude"]
        if "battery_level" in kwargs and kwargs["battery_level"] is not None:
            update_fields["battery_level"] = int(kwargs["battery_level"])
        if "signal_strength" in kwargs and kwargs["signal_strength"] is not None:
            update_fields["signal_strength"] = int(kwargs["signal_strength"])
        if "device_name" in kwargs and kwargs["device_name"] is not None:
            update_fields["device_name"] = kwargs["device_name"]
        if "device_type" in kwargs and kwargs["device_type"] is not None:
            update_fields["device_type"] = kwargs["device_type"]
        if "websocket_channel" in kwargs and kwargs["websocket_channel"] is not None:
            update_fields["websocket_channel"] = kwargs["websocket_channel"]

        update_fields["last_seen"] = timezone.now()
        update_fields["is_active"] = True

        MeshPeer.objects.filter(peer_id=peer_id).update(**update_fields)
        logger.debug(f"Heartbeat updated for peer {peer_id}")
        return True
    except Exception:
        logger.exception("Failed to update heartbeat for %s", peer_id)
        return False


def get_active_peers(latitude=None, longitude=None, max_distance_km=5.0):
    """Return peers that are active and recently seen. If latitude/longitude provided, filter by distance."""
    threshold = timezone.now() - timedelta(seconds=HEARTBEAT_TIMEOUT_SECONDS)
    qs = MeshPeer.objects.filter(is_active=True, last_seen__gte=threshold)
    peers = []
    for p in qs:
        try:
            if latitude is not None and longitude is not None and p.latitude is not None and p.longitude is not None:
                dist = EmergencyMeshService.calculate_distance(latitude, longitude, float(p.latitude), float(p.longitude))
                if dist is None or dist > max_distance_km:
                    continue
            peers.append(p)
        except Exception:
            continue
    return peers


def remove_inactive_peers(timeout_seconds=HEARTBEAT_TIMEOUT_SECONDS):
    """Mark peers as inactive if their last_seen is older than timeout."""
    threshold = timezone.now() - timedelta(seconds=timeout_seconds)
    try:
        updated = MeshPeer.objects.filter(last_seen__lt=threshold, is_active=True).update(is_active=False)
        if updated:
            logger.debug(f"Marked {updated} peers inactive due to missing heartbeat")
        return updated
    except Exception:
        logger.exception("Failed to remove inactive peers")
        return 0


def to_public_dict(peer):
    return {
        "peer_id": peer.peer_id,
        "user_id": getattr(peer.user, "id", None),
        "device_name": peer.device_name or str(peer.peer_id),
        "device_type": peer.device_type,
        "battery_level": peer.battery_level,
        "signal_strength": peer.signal_strength,
        "latitude": float(peer.latitude) if peer.latitude is not None else None,
        "longitude": float(peer.longitude) if peer.longitude is not None else None,
        "last_seen": peer.last_seen.isoformat() if peer.last_seen else None,
        "is_active": peer.is_active,
    }
