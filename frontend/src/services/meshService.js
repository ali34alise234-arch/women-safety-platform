import { api } from "./api";
import OfflineStore from "./offlineStore";

const STORAGE_KEY = "ws_mesh_peer_id";
const CHANNEL_NAME = "women-safety-mesh";
const STUN_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

let peerId = null;
let broadcastChannel = null;
let signalPollInterval = null;
let onPacketReceived = null;
const peerConnections = new Map();
let ws = null;
let wsReconnectTimer = null;
let wsConnected = false;
const WS_RECONNECT_BASE = 2000;
const WS_RECONNECT_MAX = 30000;
let wsReconnectAttempts = 0;
let heartbeatInterval = null;

function getPeerId() {
  if (peerId) return peerId;
  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) {
    peerId = existing;
    return peerId;
  }
  peerId = `mesh-${Math.random().toString(36).slice(2)}-${Date.now()}`;
  window.localStorage.setItem(STORAGE_KEY, peerId);
  return peerId;
}

function createPeerConnection(targetPeerId) {
  if (peerConnections.has(targetPeerId)) {
    return peerConnections.get(targetPeerId);
  }

  const connection = new RTCPeerConnection({ iceServers: STUN_SERVERS });
  const dataChannel = connection.createDataChannel("women-safety-emergency");

  dataChannel.onopen = () => {
    console.debug("Mesh data channel open", targetPeerId);
  };

  dataChannel.onmessage = (event) => {
    try {
      const packet = JSON.parse(event.data);
      if (onPacketReceived) {
        onPacketReceived({ packet, source: "webrtc", peerId: targetPeerId });
      }
      // send ack back when possible
      try {
        if (packet && packet._packet_id) {
          const ack = JSON.stringify({ action: "ack", _packet_id: packet._packet_id });
          if (dataChannel && dataChannel.readyState === "open") dataChannel.send(ack);
        }
      } catch (e) {
        console.debug("Failed to send ack", e);
      }
    } catch (err) {
      console.warn("Invalid mesh packet received", err);
    }
  };

  connection.ondatachannel = (event) => {
    const channel = event.channel;
    channel.onmessage = (evt) => {
      try {
        const packet = JSON.parse(evt.data);
        if (onPacketReceived) {
          onPacketReceived({ packet, source: "webrtc", peerId: targetPeerId });
        }
        try {
          if (packet && packet._packet_id) {
            const ack = JSON.stringify({ action: "ack", _packet_id: packet._packet_id });
            if (channel && channel.readyState === "open") channel.send(ack);
          }
        } catch (e) {
          console.debug("Failed to send ack on inbound channel", e);
        }
      } catch (err) {
        console.warn("Invalid data channel packet", err);
      }
    };
  };

  connection.onicecandidate = (event) => {
    if (event.candidate) {
      sendSignal({
        action: "candidate",
        receiver_peer_id: targetPeerId,
        payload: { candidate: event.candidate },
      });
    }
  };

  const record = { connection, dataChannel };
  peerConnections.set(targetPeerId, record);
  return record;
}

async function sendSignal({ action, receiver_peer_id, payload }) {
  const signal = {
    action,
    sender_peer_id: getPeerId(),
    receiver_peer_id,
    payload,
  };

  // Prefer WebSocket if available
  try {
    if (wsConnected && ws) {
      ws.send(JSON.stringify(signal));
      console.debug("WS signal sent", signal.action, receiver_peer_id);
      return;
    }
  } catch (err) {
    console.warn("WS send failed, falling back to REST", err);
  }

  // Fallback to REST signaling
  try {
    await api.post("mesh/", signal);
  } catch (error) {
    console.warn("Mesh signaling REST failure", error?.message || error);
  }
}

function buildWebsocketUrl() {
  try {
    const base = api.defaults.baseURL || "/api/";
    // convert http(s)://host[:port]/api/ -> ws(s)://host[:port]/ws/mesh/
    const url = new URL(base, window.location.origin);
    const protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const host = url.host;
    const path = "/ws/mesh/";
    const token = window.localStorage.getItem("ws_access_token");
    const peer = getPeerId();
    const q = new URLSearchParams();
    if (token) q.set("token", token);
    if (peer) q.set("peer_id", peer);
    return `${protocol}//${host}${path}?${q.toString()}`;
  } catch (err) {
    return null;
  }
}

function setupWebsocket() {
  if (ws) {
    try {
      ws.close();
    } catch (e) {}
    ws = null;
    wsConnected = false;
  }

  const wsUrl = buildWebsocketUrl();
  if (!wsUrl) return;

  try {
    ws = new WebSocket(wsUrl);
  } catch (err) {
    console.warn("Failed to construct WebSocket", err);
    return;
  }

  ws.onopen = () => {
    wsConnected = true;
    wsReconnectAttempts = 0;
    console.debug("Mesh WS connected", wsUrl);
    // announce presence over WS for faster discovery
    announcePresence().catch(() => {});
    // send websocket announce with device info when available
    try {
      const peer = getPeerId();
      const deviceInfo = {
        peer_id: peer,
        device_name: window.localStorage.getItem('ws_user_device_name') || navigator.userAgent.split(')')[0] || peer,
        device_type: navigator.userAgent || 'browser',
        battery_level: null,
        signal_strength: null,
        location: null,
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          deviceInfo.location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          try {
            if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'announce', sender_peer_id: peer, payload: deviceInfo }));
          } catch (e) {
            console.debug('WS announce send failed', e);
          }
        }, () => {
          try {
            if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'announce', sender_peer_id: peer, payload: deviceInfo }));
          } catch (e) {
            console.debug('WS announce send failed', e);
          }
        }, { timeout: 3000 });
      } else {
        try {
          if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'announce', sender_peer_id: peer, payload: deviceInfo }));
        } catch (e) {
          console.debug('WS announce send failed', e);
        }
      }

      // Try to get battery level where supported
      if (navigator.getBattery) {
        navigator.getBattery().then((b) => {
          deviceInfo.battery_level = Math.round(b.level * 100);
          try {
            if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'heartbeat', sender_peer_id: peer, payload: deviceInfo }));
          } catch (e) {
            console.debug('WS heartbeat send failed', e);
          }
        }).catch(() => {});
      }

      // start heartbeat interval
      try {
        if (heartbeatInterval) window.clearInterval(heartbeatInterval);
        heartbeatInterval = window.setInterval(async () => {
          try {
            const hb = { peer_id: peer, device_name: deviceInfo.device_name, device_type: deviceInfo.device_type };
            if (navigator.getBattery) {
              try {
                const b = await navigator.getBattery();
                hb.battery_level = Math.round(b.level * 100);
              } catch (e) {}
            }
            if (navigator.geolocation) {
              navigator.geolocation.getCurrentPosition((pos) => {
                hb.location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
                try {
                  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'heartbeat', sender_peer_id: peer, payload: hb }));
                } catch (e) {}
              }, () => {
                try {
                  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'heartbeat', sender_peer_id: peer, payload: hb }));
                } catch (e) {}
              }, { timeout: 3000 });
            } else {
              try {
                if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'heartbeat', sender_peer_id: peer, payload: hb }));
              } catch (e) {}
            }
          } catch (e) {
            console.debug('heartbeat interval error', e);
          }
        }, 8000);
      } catch (e) {
        console.debug('failed to start heartbeat interval', e);
      }
    } catch (e) {
      console.debug('announce/heartbeat init failed', e);
    }
  };

  ws.onmessage = (evt) => {
    try {
      const data = JSON.parse(evt.data);
      if (!data) return;
      // peers update broadcast
      if (data.type === 'peers_update' && data.peers) {
        if (onPacketReceived) onPacketReceived({ type: 'peers_update', peers: data.peers });
        return;
      }
      // treat as incoming signal
      handleIncomingSignal(data).catch((e) => console.warn("handleIncomingSignal error", e));
    } catch (err) {
      console.warn("Invalid WS message", err);
    }
  };

  ws.onclose = (ev) => {
    wsConnected = false;
    console.debug("Mesh WS closed", ev.code, ev.reason);
    scheduleWsReconnect();
    if (heartbeatInterval) {
      window.clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
  };

  ws.onerror = (err) => {
    console.warn("Mesh WS error", err);
    try {
      ws.close();
    } catch (e) {}
  };
}

function scheduleWsReconnect() {
  if (wsReconnectTimer) return;
  wsReconnectAttempts += 1;
  const delay = Math.min(WS_RECONNECT_BASE * Math.pow(1.5, wsReconnectAttempts), WS_RECONNECT_MAX);
  wsReconnectTimer = window.setTimeout(() => {
    wsReconnectTimer = null;
    setupWebsocket();
  }, delay);
}

async function createOffer(targetPeerId) {
  try {
    const { connection, dataChannel } = createPeerConnection(targetPeerId);
    const offer = await connection.createOffer();
    await connection.setLocalDescription(offer);
    await sendSignal({
      action: "offer",
      receiver_peer_id: targetPeerId,
      payload: { sdp: offer.sdp, type: offer.type },
    });
    return dataChannel;
  } catch (err) {
    console.warn("Failed to create mesh offer", err);
    throw err;
  }
}

async function handleIncomingSignal(signal) {
  const { action, sender_peer_id, payload } = signal;
  const targetPeerId = sender_peer_id;
  if (!targetPeerId) return;

  if (action === "offer") {
    const connection = createPeerConnection(targetPeerId).connection;
    await connection.setRemoteDescription({ type: payload.type, sdp: payload.sdp });
    const answer = await connection.createAnswer();
    await connection.setLocalDescription(answer);
    await sendSignal({
      action: "answer",
      receiver_peer_id: targetPeerId,
      payload: { sdp: answer.sdp, type: answer.type },
    });
    return;
  }

  if (action === "answer") {
    const record = peerConnections.get(targetPeerId);
    if (!record) return;
    await record.connection.setRemoteDescription({ type: payload.type, sdp: payload.sdp });
    return;
  }

  if (action === "candidate") {
    const record = peerConnections.get(targetPeerId);
    if (!record) return;
    try {
      await record.connection.addIceCandidate(payload.candidate);
    } catch (err) {
      console.warn("Failed to add ICE candidate", err);
    }
    return;
  }

  if (action === "emergency-packet") {
    if (onPacketReceived) {
      onPacketReceived({ packet: payload, source: "mesh", peerId: targetPeerId });
    }
  }
}

function handleBroadcastMessage(event) {
  const data = event.data;
  if (!data?.type) return;

  if (data.type === "announce") {
    return;
  }

  if (data.type === "emergency-packet" && data.senderPeerId !== getPeerId()) {
    if (onPacketReceived) {
      onPacketReceived({ packet: data.packet, source: "local-broadcast", peerId: data.senderPeerId });
    }
  }
}

async function pollSignals() {
  // REST polling fallback when websocket not available
  if (wsConnected) return;
  if (!navigator.onLine) return;
  const peer_id = getPeerId();
  try {
    const response = await api.get("mesh/", {
      params: { action: "poll", peer_id },
    });
    if (response?.data?.signals) {
      response.data.signals.forEach((s) => handleIncomingSignal(s).catch(() => {}));
    }
  } catch (err) {
    console.debug("Mesh polling skipped", err?.message || err);
  }
}

async function announcePresence(location = {}) {
  // If location not provided, attempt to read current geolocation to register an accurate peer location
  let payloadLocation = location || {};
  if ((!payloadLocation || !payloadLocation.latitude || !payloadLocation.longitude) && typeof navigator !== "undefined" && navigator.geolocation) {
    try {
      // attempt to get a quick current position without prompting if possible
      const pos = await new Promise((resolve, reject) => {
        const called = { v: false };
        navigator.geolocation.getCurrentPosition(
          (p) => {
            if (called.v) return;
            called.v = true;
            resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude });
          },
          (err) => {
            if (called.v) return;
            called.v = true;
            reject(err);
          },
          { timeout: 3000, maximumAge: 60000 }
        );
      }).catch(() => null);
      if (pos) payloadLocation = { ...payloadLocation, ...pos };
    } catch (err) {
      // ignore geolocation errors — presence can still be announced without coords
    }
  }

  if (navigator.onLine) {
    try {
      await api.post("mesh/", {
        action: "announce",
        sender_peer_id: getPeerId(),
        payload: {
          peer_id: getPeerId(),
          location: payloadLocation,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.warn("Mesh announce failed", err);
    }
  }

  if (typeof BroadcastChannel !== "undefined") {
    if (!broadcastChannel) {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
      broadcastChannel.onmessage = handleBroadcastMessage;
    }
    broadcastChannel.postMessage({
      type: "announce",
      senderPeerId: getPeerId(),
      location,
      timestamp: new Date().toISOString(),
    });
  }
}

async function discoverRemotePeers(location = {}) {
  if (!navigator.onLine) {
    return [];
  }

  const params = {
    action: "discover",
    peer_id: getPeerId(),
  };
  if (location && location.latitude != null && location.longitude != null) {
    params.latitude = location.latitude;
    params.longitude = location.longitude;
  }

  try {
    const response = await api.get("mesh/", { params });
    return response.data?.peers || [];
  } catch (err) {
    console.warn("Mesh peer discovery failed", err);
    return [];
  }
}


const MeshService = {
  get peerId() {
    return getPeerId();
  },

  init(onPacket) {
    onPacketReceived = onPacket;
    getPeerId();

    if (typeof BroadcastChannel !== "undefined") {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
      broadcastChannel.onmessage = handleBroadcastMessage;
    }

    if (navigator.onLine) {
        // attempt websocket connection first
        setupWebsocket();
        pollSignals();
        if (!signalPollInterval) {
          signalPollInterval = window.setInterval(pollSignals, 5000);
        }
    }

    window.addEventListener("online", () => {
      // re-establish ws and announce presence
      setupWebsocket();
      announcePresence();
      pollSignals();
    });
  },

  async broadcastEmergencyPacket(packet) {
    if (!packet) return;
    const localPayload = {
      ...packet,
      user_name: packet.user_name || "Unknown user",
      time: packet.time || new Date().toISOString(),
      message: packet.message || "Emergency detected",
    };

    if (broadcastChannel) {
      broadcastChannel.postMessage({
        type: "emergency-packet",
        senderPeerId: getPeerId(),
        packet: localPayload,
      });
    }

    // Attempt to send via already-open data channels first
    try {
      peerConnections.forEach(({ connection, dataChannel }, peerIdKey) => {
        try {
          if (dataChannel && dataChannel.readyState === 'open') {
            dataChannel.send(JSON.stringify({ type: 'emergency-packet', ...localPayload }));
          }
        } catch (err) {
          // ignore per-connection errors
        }
      });
    } catch (err) {
      // ignore
    }

    if (navigator.onLine) {
      const peers = await discoverRemotePeers({
        latitude: packet.latitude,
        longitude: packet.longitude,
      });

      await Promise.all(
        peers.map(async (peer) => {
          if (!peer || !peer.peer_id || peer.peer_id === getPeerId()) {
            return;
          }
          try {
            const { dataChannel } = createPeerConnection(peer.peer_id);
            if (dataChannel && dataChannel.readyState === "open") {
              dataChannel.send(JSON.stringify({ type: "emergency-packet", ...localPayload }));
            } else if (dataChannel) {
              dataChannel.onopen = () => {
                dataChannel.send(JSON.stringify({ type: "emergency-packet", ...localPayload }));
              };
            }
            await createOffer(peer.peer_id);
          } catch (err) {
            console.debug("WebRTC emergency packet fallback failed", err);
          }
        })
      );
    }
  },

  async refreshPresence(location = {}) {
    await announcePresence(location);
  },

  // Discover nearby peers and return list (safe, non-destructive helper)
  async discoverNearby(location = {}) {
    try {
      const peers = await discoverRemotePeers(location);
      return peers || [];
    } catch (err) {
      console.warn("discoverNearby failed", err);
      return [];
    }
  },

  // Convenience helper: count nearby peers for UI/status
  async nearbyCount(location = {}) {
    try {
      const peers = await discoverRemotePeers(location);
      const now = Date.now();
      // consider only peers seen within the last 2 minutes
      const recent = (peers || []).filter((p) => {
        try {
          if (!p || !p.peer_id || p.peer_id === getPeerId()) return false;
          if (!p.last_seen) return true;
          const last = new Date(p.last_seen).getTime();
          if (isNaN(last)) return true;
          return now - last <= 2 * 60 * 1000;
        } catch (err) {
          return false;
        }
      });
      return recent.length;
    } catch (err) {
      console.warn("nearbyCount failed", err);
      return 0;
    }
  },

  teardown() {
    if (signalPollInterval) {
      window.clearInterval(signalPollInterval);
      signalPollInterval = null;
    }
    if (broadcastChannel) {
      broadcastChannel.close();
      broadcastChannel = null;
    }
    peerConnections.forEach(({ connection }) => {
      connection.close();
    });
    peerConnections.clear();
    try {
      if (ws) {
        ws.close();
        ws = null;
      }
    } catch (e) {}
    if (heartbeatInterval) {
      window.clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
  },
};

export default MeshService;
