import OfflineStore from "./offlineStore";
import { alertApi } from "./api";

const SYNC_TAG = "sync-pending-alerts";

const SyncService = {
  async queueEmergencyAlert(packet) {
    const queued = await OfflineStore.enqueuePendingAlert(packet);
    if (!queued) {
      throw new Error("Unable to queue emergency packet for offline sync.");
    }

    if (navigator.serviceWorker && "SyncManager" in window) {
      try {
        const registration = await navigator.serviceWorker.ready;
        if (registration.sync) {
          await registration.sync.register(SYNC_TAG);
        }
      } catch (err) {
        console.warn("Background sync registration failed", err);
      }
    }

    if (navigator.onLine) {
      await this.syncPendingAlerts();
    }

    return queued;
  },

  async syncPendingAlerts() {
    if (!navigator.onLine) {
      return null;
    }

    const pendingAlerts = await OfflineStore.getPendingAlerts();
    if (!pendingAlerts || !pendingAlerts.length) {
      return null;
    }

    try {
      const payload = {
        offline_alerts: pendingAlerts.map((item) => ({
          ...item.packet,
          local_id: item.id,
          queued_at: item.createdAt,
        })),
      };

      const response = await alertApi.sync(payload);
      if (response?.data?.results) {
        await Promise.all(
          pendingAlerts.map(async (item) => {
            await OfflineStore.deletePendingAlert(item.id);
          })
        );
      }

      if (response?.data?.synced_alerts) {
        await OfflineStore.saveAlerts(response.data.synced_alerts);
      }

      return response.data;
    } catch (error) {
      console.warn("Sync failed", error);
      return null;
    }
  },

  async getPendingCount() {
    try {
      const pending = await OfflineStore.getPendingAlerts();
      return Array.isArray(pending) ? pending.length : 0;
    } catch (err) {
      console.warn("getPendingCount failed", err);
      return 0;
    }
  },
};

export default SyncService;
