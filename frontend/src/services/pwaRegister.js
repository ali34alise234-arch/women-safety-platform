import SyncService from "./syncService";

async function sendAuthTokenToWorker(token) {
  if (!navigator.serviceWorker) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    if (registration.active) {
      registration.active.postMessage({ type: "SET_AUTH_TOKEN", token });
    }
  } catch (err) {
    console.warn("Unable to send auth token to service worker", err);
  }
}

export async function registerPWA() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    console.debug("Service worker registered", registration.scope);
    await sendAuthTokenToWorker(window.localStorage.getItem("ws_access_token"));
  } catch (error) {
    console.warn("Service worker registration failed", error);
  }

  window.addEventListener("online", () => {
    SyncService.syncPendingAlerts();
  });

  window.addEventListener("offline", () => {
    console.info("App is offline. Pending alerts will sync when connection returns.");
  });
}

export async function updateServiceWorkerAuthToken(token) {
  await sendAuthTokenToWorker(token);
}
