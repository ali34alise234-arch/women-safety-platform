import OfflineStore from './offlineStore';
import SyncService from './syncService';
import MeshService from './meshService';
import { alertApi } from './api';

const POLL_INTERVAL = 5000;

const RetryService = {
  _interval: null,
  _running: false,

  async _processPending() {
    try {
      const pending = await OfflineStore.getPendingAlerts();
      if (!pending || pending.length === 0) return;

      if (navigator.onLine) {
        // Prefer batch sync via SyncService
        await SyncService.syncPendingAlerts();
        return;
      }

      // If offline, try local mesh broadcast so nearby peers may receive it
      await Promise.all(pending.map(async (item) => {
        try {
          const packet = item.packet || {};
          // increment retry count
          await OfflineStore.updatePendingAlert(item.id, { retryCount: (item.retryCount || 0) + 1, lastAttempt: new Date().toISOString() });
          // broadcast locally via broadcast channel/webrtc
          try {
            await MeshService.broadcastEmergencyPacket({
              user_name: packet.user_name || 'Unknown',
              location: packet.location || 'Unknown',
              time: packet.time || new Date().toISOString(),
              message: packet.message || 'Emergency',
              latitude: packet.latitude,
              longitude: packet.longitude,
              _packet_id: packet._packet_id,
            });
          } catch (err) {
            // ignore mesh failures
          }
        } catch (err) {
          console.warn('RetryService processing error', err);
        }
      }));
    } catch (err) {
      console.warn('RetryService failed', err);
    }
  },

  start() {
    if (this._running) return;
    this._running = true;
    this._processPending();
    this._interval = window.setInterval(() => this._processPending(), POLL_INTERVAL);
    window.addEventListener('online', () => this._processPending());
  },

  stop() {
    if (!this._running) return;
    window.clearInterval(this._interval);
    this._interval = null;
    this._running = false;
    window.removeEventListener('online', () => this._processPending());
  },
};

export default RetryService;
