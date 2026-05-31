import axios from "axios";

// Pick API base URL with robust defaults for development.
function detectDefaultApiUrl() {
  // If user provided explicit override, use it.
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;

  // In development try the same host as the browser with port 8000 first.
  if (import.meta.env.MODE === 'development' && typeof window !== 'undefined') {
    try {
      const host = window.location.hostname || '127.0.0.1';
      // common developer backend port
      const candidate = `http://${host}:8000/api/`;
      console.debug('API candidate set to', candidate);
      return candidate;
    } catch (e) {
      return 'http://127.0.0.1:8000/api/';
    }
  }

  // Production: use relative path
  return '/api/';
}

const defaultApiUrl = detectDefaultApiUrl();

const api = axios.create({
  baseURL: defaultApiUrl,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 10000,
});

async function checkBackend(timeout = 3000) {
  try {
    // request base URL; any HTTP response means the host is reachable
    const res = await axios.get(defaultApiUrl, { timeout });
    return true;
  } catch (err) {
    // If server responded but with non-200 (err.response exists), treat as reachable
    if (err && err.response) return true;
    return false;
  }
}

function getBaseUrl() {
  return defaultApiUrl;
}

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("ws_access_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      window.localStorage.removeItem("ws_access_token");
      window.localStorage.removeItem("ws_refresh_token");
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => api.post("auth/register/", payload),
  login: (payload) => api.post("auth/login/", payload),
  fetchProfile: () => api.get("auth/me/"),
  updateTheme: (payload) => api.patch("auth/theme/", payload),
};

export const contactsApi = {
  list: () => api.get("contacts/"),
  create: (payload) => api.post("contacts/", payload),
  update: (id, payload) => api.put(`contacts/${id}/`, payload),
  remove: (id) => api.delete(`contacts/${id}/`),
  latest: () => api.get("contacts/latest/"),
  save: (payload) => api.post("contacts/save-contact/", payload),
  getCurrent: () => api.get("contacts/get-contact/"),
};

export const alertApi = {
  list: () => api.get("alerts/"),
  triggerSOS: (payload) => api.post("alerts/sos/", payload),
  sendSOSEmail: (payload) => api.post("alerts/send-email/", payload),
  sync: (payload) => api.post("sync/", payload),
};

export const meshApi = {
  postSignal: (payload) => api.post("mesh/", payload),
  discover: (params) => api.get("mesh/", { params }),
};

export const offlineApi = {
  queue: (payload) => api.post("offline-alerts/", payload),
};

export const locationApi = {
  save: (payload) => api.post("alerts/save-location/", payload),
  latest: () => api.get("alerts/location/latest/"),
  get: () => api.get("alerts/get-location/"),
};

export const incidentApi = {
  list: () => api.get("incidents/"),
  create: (payload) => api.post("incidents/", payload),
};

export const adminApi = {
  analytics: () => api.get("admin/analytics/"),
  logs: () => api.get("admin/logs/"),
};

export const assistantApi = {
  chat: (payload) => api.post("assistant/chat/", payload),
  history: () => api.get("assistant/chat/"),
  clear: () => api.post("assistant/clear/"),
};

export { api };
export default api;
export { checkBackend, getBaseUrl };

