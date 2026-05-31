const CACHE_NAME = "women-safety-platform-cache-v1";
const OFFLINE_URL = "/offline.html";
let authToken = null;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(["/", "/index.html", OFFLINE_URL, "/manifest.webmanifest", "/icons/icon.svg"]);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }

  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(request).then((cached) => cached || caches.match(OFFLINE_URL));
      })
  );
});

self.addEventListener("sync", (event) => {
  if (event.tag === "sync-pending-alerts") {
    event.waitUntil(syncPendingAlerts());
  }
});

self.addEventListener("message", (event) => {
  if (!event.data) {
    return;
  }

  if (event.data.type === "SET_AUTH_TOKEN") {
    authToken = event.data.token;
  }
});

async function openOfflineDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("women-safety-platform", 1);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains("pendingAlerts")) {
        db.createObjectStore("pendingAlerts", { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getPendingAlertsFromDb() {
  const db = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("pendingAlerts", "readonly");
    const store = tx.objectStore("pendingAlerts");
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function deletePendingAlertFromDb(id) {
  const db = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("pendingAlerts", "readwrite");
    const store = tx.objectStore("pendingAlerts");
    const request = store.delete(id);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
}

async function syncPendingAlerts() {
  try {
    const pendingAlerts = await getPendingAlertsFromDb();
    if (!pendingAlerts.length || !authToken) {
      return;
    }

    const payload = {
      offline_alerts: pendingAlerts.map((item) => ({
        ...item.packet,
        local_id: item.id,
        queued_at: item.createdAt,
      })),
    };

    const response = await fetch("/api/sync/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Sync failed with status ${response.status}`);
    }

    const result = await response.json();
    if (result?.results?.length) {
      await Promise.all(result.results.map((item) => deletePendingAlertFromDb(item.packet?.local_id || item.packet?.id)));
    }
  } catch (error) {
    console.warn("Service worker sync failed", error);
  }
}
