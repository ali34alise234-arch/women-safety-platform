const DB_NAME = "women-safety-platform";
const DB_VERSION = 1;
const STORE_NAMES = {
  profile: "profile",
  contacts: "contacts",
  alerts: "alerts",
  pendingAlerts: "pendingAlerts",
  settings: "settings",
};

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAMES.profile)) {
        db.createObjectStore(STORE_NAMES.profile, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_NAMES.contacts)) {
        db.createObjectStore(STORE_NAMES.contacts, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_NAMES.alerts)) {
        db.createObjectStore(STORE_NAMES.alerts, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_NAMES.pendingAlerts)) {
        db.createObjectStore(STORE_NAMES.pendingAlerts, { keyPath: "id", autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(STORE_NAMES.settings)) {
        db.createObjectStore(STORE_NAMES.settings, { keyPath: "key" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction(storeName, mode, callback) {
  const db = await openDatabase();
  const tx = db.transaction(storeName, mode);
  const store = tx.objectStore(storeName);
  const result = callback(store);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

const OfflineStore = {
  async saveUserProfile(profile) {
    if (!profile) return null;
    await transaction(STORE_NAMES.profile, "readwrite", (store) => {
      store.put({ key: "profile", value: profile });
    });
    return profile;
  },

  async getUserProfile() {
    const db = await openDatabase();
    return promisify(db.transaction(STORE_NAMES.profile, "readonly").objectStore(STORE_NAMES.profile).get("profile")).then((result) => result?.value ?? null);
  },

  async saveContacts(contacts = []) {
    return transaction(STORE_NAMES.contacts, "readwrite", (store) => {
      store.clear();
      (contacts || []).forEach((contact) => {
        if (contact?.id != null) {
          store.put(contact);
        }
      });
    });
  },

  async getContacts() {
    const db = await openDatabase();
    const store = db.transaction(STORE_NAMES.contacts, "readonly").objectStore(STORE_NAMES.contacts);
    return promisify(store.getAll());
  },

  async saveAlerts(alerts = []) {
    return transaction(STORE_NAMES.alerts, "readwrite", (store) => {
      store.clear();
      (alerts || []).forEach((alert) => {
        if (alert?.id != null) {
          store.put(alert);
        }
      });
    });
  },

  async getAlerts() {
    const db = await openDatabase();
    const store = db.transaction(STORE_NAMES.alerts, "readonly").objectStore(STORE_NAMES.alerts);
    return promisify(store.getAll());
  },

  async enqueuePendingAlert(packet) {
    if (!packet) {
      throw new Error("Invalid emergency packet");
    }
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAMES.pendingAlerts, "readwrite");
      const store = tx.objectStore(STORE_NAMES.pendingAlerts);
      // ensure packet has a stable local packet id for deduplication
      const packetId = packet._packet_id || `local-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
      const item = {
        packet: { ...packet, _packet_id: packetId },
        createdAt: new Date().toISOString(),
        status: "queued",
        retryCount: 0,
        lastAttempt: null,
      };
      const request = store.add(item);
      request.onsuccess = () => resolve({ id: request.result, ...item });
      request.onerror = () => reject(request.error);
    });
  },

  async updatePendingAlert(id, updates = {}) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAMES.pendingAlerts, "readwrite");
      const store = tx.objectStore(STORE_NAMES.pendingAlerts);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (!existing) return resolve(null);
        const merged = { ...existing, ...updates };
        const putReq = store.put(merged);
        putReq.onsuccess = () => resolve(putReq.result);
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  },

  async getPendingAlerts() {
    const db = await openDatabase();
    const store = db.transaction(STORE_NAMES.pendingAlerts, "readonly").objectStore(STORE_NAMES.pendingAlerts);
    return promisify(store.getAll());
  },

  async deletePendingAlert(id) {
    return transaction(STORE_NAMES.pendingAlerts, "readwrite", (store) => {
      store.delete(id);
    });
  },

  async saveSetting(key, value) {
    if (!key) return null;
    return transaction(STORE_NAMES.settings, "readwrite", (store) => {
      store.put({ key, value });
    });
  },

  async getSetting(key) {
    if (!key) return null;
    const db = await openDatabase();
    return promisify(db.transaction(STORE_NAMES.settings, "readonly").objectStore(STORE_NAMES.settings).get(key)).then((result) => result?.value ?? null);
  },
};

export default OfflineStore;
