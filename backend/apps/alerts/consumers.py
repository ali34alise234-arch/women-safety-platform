import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone

from .models import MeshPeer, MeshSignal
from . import mesh_service
from asgiref.sync import sync_to_async

logger = logging.getLogger("apps.alerts.consumers")


class MeshSignalingConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Accept connection; peer will identify itself via query params on first message
        await self.accept()
        self.peer_id = None
        logger.debug(f"WebSocket connection accepted: {self.channel_name}")
        # join broadcast group for peer list updates
        try:
            await self.channel_layer.group_add("mesh_broadcast", self.channel_name)
        except Exception:
            logger.exception("Failed to join mesh_broadcast group")
        # Try to read peer_id from query string and join group
        try:
            qs = self.scope.get("query_string", b"").decode()
            params = dict([p.split("=") for p in qs.split("&") if p and "=" in p])
            pid = params.get("peer_id")
            if pid:
                self.peer_id = pid
                await self.channel_layer.group_add(f"mesh_peer_{self.peer_id}", self.channel_name)
                # mark peer active
                try:
                    # register minimal peer info synchronously via sync_to_async
                    await sync_to_async(mesh_service.register_peer)(
                        self.peer_id,
                        user=self.scope.get("user") if self.scope.get("user") and self.scope.get("user").is_authenticated else None,
                        websocket_channel=self.channel_name,
                    )
                    # prune stale peers after registering
                    try:
                        await sync_to_async(mesh_service.remove_inactive_peers)()
                    except Exception:
                        pass
                except Exception:
                    pass
        except Exception:
            pass

    async def disconnect(self, close_code):
        if self.peer_id:
            try:
                await sync_to_async(MeshPeer.objects.filter(peer_id=self.peer_id).update)(is_active=False)
                logger.debug(f"Peer marked inactive on disconnect: {self.peer_id}")
                # broadcast updated peer list
                peers = await sync_to_async(mesh_service.get_active_peers)()
                public = [mesh_service.to_public_dict(p) for p in peers]
                await self.channel_layer.group_send("mesh_broadcast", {"type": "mesh.peers", "peers": public})
            except Exception:
                pass
        logger.debug(f"WebSocket disconnected: {self.channel_name} code={close_code}")

    async def receive(self, text_data=None, bytes_data=None):
        try:
            data = json.loads(text_data or "{}")
        except Exception:
            data = {}

        action = data.get("action")
        sender_peer_id = data.get("sender_peer_id")
        receiver_peer_id = data.get("receiver_peer_id")
        payload = data.get("payload") or {}

        # If client hasn't set peer_id yet, set it now
        if sender_peer_id and not self.peer_id:
            self.peer_id = sender_peer_id

        logger.debug(f"Received websocket action={action} from={sender_peer_id} to={receiver_peer_id}")

        # Persist announce to MeshPeer if provided
        if action == "announce" and payload.get("peer_id"):
            try:
                peer_id = payload.get("peer_id")
                await sync_to_async(mesh_service.register_peer)(
                    peer_id,
                    user=self.scope.get("user") if self.scope.get("user") and self.scope.get("user").is_authenticated else None,
                    device_name=payload.get("device_name"),
                    device_type=payload.get("device_type"),
                    battery_level=payload.get("battery_level"),
                    signal_strength=payload.get("signal_strength"),
                    websocket_channel=self.channel_name,
                    latitude=payload.get("location", {}).get("latitude"),
                    longitude=payload.get("location", {}).get("longitude"),
                )
                logger.debug(f"Peer announce registered: {peer_id}")
                # prune stale peers then broadcast updated peer list
                try:
                    await sync_to_async(mesh_service.remove_inactive_peers)()
                except Exception:
                    pass
                peers = await sync_to_async(mesh_service.get_active_peers)()
                public = [mesh_service.to_public_dict(p) for p in peers]
                await self.channel_layer.group_send("mesh_broadcast", {"type": "mesh.peers", "peers": public})
            except Exception:
                logger.exception("Failed to persist MeshPeer announce")

        # Create MeshSignal record and attempt delivery to receiver via channel layer
        if action and sender_peer_id:
            try:
                MeshSignal.objects.create(
                    sender_user=self.scope.get("user") if self.scope.get("user") and self.scope.get("user").is_authenticated else None,
                    receiver_user=None,
                    sender_peer_id=sender_peer_id,
                    receiver_peer_id=receiver_peer_id,
                    action=action,
                    payload=payload,
                )
            except Exception:
                logger.exception("Failed to create MeshSignal")

        # Heartbeat update
        if action == "heartbeat" and sender_peer_id:
            try:
                await sync_to_async(mesh_service.update_heartbeat)(
                    sender_peer_id,
                    latitude=payload.get("location", {}).get("latitude"),
                    longitude=payload.get("location", {}).get("longitude"),
                    battery_level=payload.get("battery_level"),
                    signal_strength=payload.get("signal_strength"),
                    device_name=payload.get("device_name"),
                    device_type=payload.get("device_type"),
                    websocket_channel=self.channel_name,
                )
                logger.debug(f"Heartbeat received from {sender_peer_id}")
                # prune stale peers then broadcast updated peer list
                try:
                    await sync_to_async(mesh_service.remove_inactive_peers)()
                except Exception:
                    pass
                peers = await sync_to_async(mesh_service.get_active_peers)()
                public = [mesh_service.to_public_dict(p) for p in peers]
                await self.channel_layer.group_send("mesh_broadcast", {"type": "mesh.peers", "peers": public})
            except Exception:
                logger.exception("Failed to update heartbeat for %s", sender_peer_id)

        # If receiver is connected to a channel group, forward
        if receiver_peer_id:
            await self.channel_layer.group_send(
                f"mesh_peer_{receiver_peer_id}",
                {
                    "type": "mesh.message",
                    "payload": {
                        "action": action,
                        "sender_peer_id": sender_peer_id,
                        "payload": payload,
                    },
                },
            )

        # Also, join a group for this peer so other servers/processes can forward messages
        if self.peer_id:
            await self.channel_layer.group_add(f"mesh_peer_{self.peer_id}", self.channel_name)

    async def mesh_message(self, event):
        # generic mesh events: either a direct signal payload or peers list
        try:
            if "peers" in event:
                payload = {"type": "peers_update", "peers": event.get("peers")}
            else:
                payload = event.get("payload") or {}
            await self.send(text_data=json.dumps(payload))
        except Exception:
            logger.exception("Failed to forward mesh message over websocket")

    async def mesh_peers(self, event):
        # explicit handler for peer list broadcasts
        try:
            payload = {"type": "peers_update", "peers": event.get("peers")}
            await self.send(text_data=json.dumps(payload))
        except Exception:
            logger.exception("Failed to send peers list")
