import api, { api as axiosApi } from './api';

const DEFAULT_TIMEOUT = 3000;

async function pingServer(timeout = DEFAULT_TIMEOUT) {
  const start = Date.now();
  try {
    // try a small GET to the API base to measure latency
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    await axiosApi.get('', { signal: controller.signal });
    clearTimeout(id);
    return Date.now() - start;
  } catch (err) {
    return null;
  }
}

const NetworkService = {
  async checkNetwork() {
    const online = typeof navigator !== 'undefined' ? !!navigator.onLine : false;
    const connectionType = (navigator.connection && navigator.connection.effectiveType) || 'unknown';
    let latency = null;
    let stable = false;
    if (online) {
      // perform 2 pings to estimate stability
      const p1 = await pingServer(2000);
      const p2 = await pingServer(2000);
      const results = [p1, p2].filter((r) => r != null);
      if (results.length) {
        latency = Math.round(results.reduce((a, b) => a + b, 0) / results.length);
        stable = results.length === 2 && results.every((r) => r < 2000);
      }
    }

    return { online, latency, stable, connectionType };
  },
};

export default NetworkService;
