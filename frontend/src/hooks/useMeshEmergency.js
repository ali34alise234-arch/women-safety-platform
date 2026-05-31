import { useEffect, useRef, useState } from 'react';
import MeshService from '../services/meshService';
import SyncService from '../services/syncService';
import { alertApi } from '../services/api';

function getRelativeTime(timestamp) {
  if (!timestamp) return 'just now';
  const diff = Math.max(0, Date.now() - new Date(timestamp).getTime());
  const seconds = Math.round(diff / 1000);
  if (seconds < 5) return 'a few seconds ago';
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} min ago`;
}

async function resolveLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
  return new Promise((resolve) => {
    let resolved = false;
    const timeout = window.setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    }, 3000);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (resolved) return;
        resolved = true;
        window.clearTimeout(timeout);
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        if (resolved) return;
        resolved = true;
        window.clearTimeout(timeout);
        resolve(null);
      },
      { enableHighAccuracy: false, timeout: 2500, maximumAge: 60000 }
    );
  });
}

function formatRelayUser(peer, index) {
  return {
    id: peer.peer_id || `relay-peer-${index}`,
    name: peer.device_name || peer.user_id || `Relay user ${index + 1}`,
    deviceType: peer.device_type || 'Unknown device',
    lastActive: peer.last_seen || new Date().toISOString(),
    lastActiveLabel: getRelativeTime(peer.last_seen),
    status: 'Active',
  };
}

export default function useMeshEmergency() {
  const [activeRelayUsers, setActiveRelayUsers] = useState([]);
  const [connectionState, setConnectionState] = useState(typeof navigator !== 'undefined' ? (navigator.onLine ? 'online' : 'offline') : 'offline');
  const [modeLabel, setModeLabel] = useState('Checking connection...');
  const [deliveryMethod, setDeliveryMethod] = useState('Awaiting status.');
  const [statusMessage, setStatusMessage] = useState('Verifying network and relay availability.');
  const [operationMessage, setOperationMessage] = useState('Ready to send a real emergency alert.');
  const [sendState, setSendState] = useState('idle');
  const [sendError, setSendError] = useState(null);
  const [canSend, setCanSend] = useState(true);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [lastSuccessfulSync, setLastSuccessfulSync] = useState(null);
  const mountedRef = useRef(true);

  function updateModeState(online, relayAvailable, queuedAlerts) {
    if (!online) {
      if (queuedAlerts) {
        setModeLabel('Offline Safe Mode');
        setDeliveryMethod('Alert is queued locally and will retry automatically once the connection returns.');
        setStatusMessage('No internet available. Pending alerts are stored securely until online.');
      } else {
        setModeLabel('Offline Safe Mode');
        setDeliveryMethod('Emergency stored securely and will send automatically when connection returns.');
        setStatusMessage('No internet available. The system is protecting your alert safely.');
      }
      return;
    }

    if (queuedAlerts) {
      setModeLabel('Queued Retry Mode');
      setDeliveryMethod('Pending alerts are queued and will retry automatically.');
      setStatusMessage('Your emergency alert is waiting for successful delivery and retrying securely.');
      return;
    }

    if (relayAvailable) {
      setModeLabel('Nearby Relay Available');
      setDeliveryMethod('Online delivery is active. Active relay users are available to support this emergency.');
      setStatusMessage('Active relay users are connected. Alerts will still send through our secure delivery service.');
      return;
    }

    setModeLabel('Online Emergency Mode');
    setDeliveryMethod('Emergency alerts will be sent immediately via WhatsApp, email and dashboard updates.');
    setStatusMessage('Internet is available. The system is ready to deliver your alert.');
  }

  async function refreshPendingCount() {
    const count = await SyncService.getPendingCount();
    if (mountedRef.current) {
      setPendingOfflineCount(count || 0);
    }
  }

  async function refreshRelayStatus() {
    const online = navigator.onLine;
    setConnectionState(online ? 'online' : 'offline');

    if (!online) {
      setActiveRelayUsers([]);
      updateModeState(false, false, pendingOfflineCount > 0);
      return;
    }

    try {
      const peers = await MeshService.discoverNearby({});
      const relayUsers = (peers || [])
        .filter((peer) => peer.peer_id !== MeshService.peerId)
        .map((peer, index) => formatRelayUser(peer, index));
      setActiveRelayUsers(relayUsers);
      updateModeState(true, relayUsers.length > 0, pendingOfflineCount > 0);
    } catch (err) {
      console.warn('Relay status refresh failed', err);
      setActiveRelayUsers([]);
      updateModeState(true, false, pendingOfflineCount > 0);
    }
  }

  useEffect(() => {
    mountedRef.current = true;

    MeshService.init((message) => {
      if (!message) return;
      if (message.type === 'peers_update' && Array.isArray(message.peers)) {
        const relayUsers = message.peers
          .filter((peer) => peer.peer_id !== MeshService.peerId)
          .map((peer, index) => formatRelayUser(peer, index));
        setActiveRelayUsers(relayUsers);
        updateModeState(navigator.onLine, relayUsers.length > 0);
      }
    });

    refreshRelayStatus();
    refreshPendingCount();

    const handleOnline = () => {
      if (!mountedRef.current) return;
      setConnectionState('online');
      refreshRelayStatus();
      refreshPendingCount();
    };

    const handleOffline = () => {
      if (!mountedRef.current) return;
      setConnectionState('offline');
      setActiveRelayUsers([]);
      updateModeState(false, false, pendingOfflineCount > 0);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      try {
        MeshService.teardown();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    updateModeState(navigator.onLine, activeRelayUsers.length > 0, pendingOfflineCount > 0);
  }, [connectionState, activeRelayUsers, pendingOfflineCount]);

  async function sendEmergency() {
    if (!mountedRef.current) return Promise.reject(new Error('Cancelled'));

    setSendError(null);
    setSendState('preparing');
    setOperationMessage('Checking connection and preparing emergency alert.');

    const location = await resolveLocation();
    const payload = {
      message: 'Emergency alert from app user',
      broadcast_all: true,
      emailjs_sent: false,
      whatsapp_client_opened: false,
    };

    if (location) {
      payload.latitude = location.latitude;
      payload.longitude = location.longitude;
      payload.location = `Lat ${location.latitude.toFixed(6)}, Lon ${location.longitude.toFixed(6)}`;
    } else {
      payload.location = 'Location unavailable';
    }

    if (!navigator.onLine) {
      setSendState('failed');
      setConnectionState('offline');
      updateModeState(false, false);
      setOperationMessage('Internet is unavailable. The alert is being saved securely.');
      await SyncService.queueEmergencyAlert(payload);
      await refreshPendingCount();
      return Promise.resolve({ queued: true });
    }

    setSendState('sending');
    setOperationMessage('Sending emergency alerts through our secure delivery service.');

    try {
      const response = await alertApi.triggerSOS(payload);
      if (response?.data?.success) {
        setSendState('delivered');
        setOperationMessage('Emergency alerts delivered successfully.');
        setLastSuccessfulSync(new Date().toISOString());

        if (activeRelayUsers.length > 0) {
          try {
            await MeshService.broadcastEmergencyPacket({
              type: 'emergency-packet',
              _packet_id: `packet-${Date.now()}`,
              time: new Date().toISOString(),
              message: payload.message,
              latitude: payload.latitude,
              longitude: payload.longitude,
              user_name: 'Emergency relay support',
            });
          } catch (err) {
            console.warn('Nearby relay broadcast failed', err);
          }
        }

        return Promise.resolve({ success: true });
      }

      throw new Error('Delivery service failed.');
    } catch (err) {
      console.warn('Emergency send failed', err);
      setSendState('failed');
      console.debug('useMeshEmergency: setting sendError -> queued');
      setSendError('Online delivery failed. The alert is queued and will retry automatically.');
      setOperationMessage('Delivery failed. Saving alert and waiting for internet recovery.');
      await SyncService.queueEmergencyAlert(payload);
      await refreshPendingCount();
      return Promise.resolve({ queued: true });
    }
  }

  return {
    activeRelayUsers,
    connectionState,
    modeLabel,
    deliveryMethod,
    statusMessage,
    operationMessage,
    sendState,
    sendError,
    canSend,
    pendingOfflineCount,
    lastSuccessfulSync,
    refreshRelayStatus,
    sendEmergency,
    clearSendError: () => {
        console.debug('useMeshEmergency: clearing sendError');
        setSendError(null);
      try {
        window.dispatchEvent(new CustomEvent('mesh:clearSendError'));
      } catch (e) {
        // ignore in non-browser environments
      }
    },
  };
}
