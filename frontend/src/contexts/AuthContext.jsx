import { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../services/api";
import OfflineStore from "../services/offlineStore";
import { updateServiceWorkerAuthToken } from "../services/pwaRegister";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem("ws_access_token");
    if (!token) {
      setLoading(false);
      return;
    }

    authApi
      .fetchProfile()
      .then(async (response) => {
        setUser(response.data);
        setIsAuthenticated(true);
        await OfflineStore.saveUserProfile(response.data);
      })
      .catch(async () => {
        const cached = await OfflineStore.getUserProfile();
        if (cached) {
          setUser(cached);
          setIsAuthenticated(true);
        } else {
          window.localStorage.removeItem("ws_access_token");
          window.localStorage.removeItem("ws_refresh_token");
        }
      })
      .finally(async () => {
        setLoading(false);
        await updateServiceWorkerAuthToken(window.localStorage.getItem("ws_access_token"));
      });
  }, []);

  const login = async ({ access, refresh, user }) => {
    window.localStorage.setItem("ws_access_token", access);
    window.localStorage.setItem("ws_refresh_token", refresh);
    setUser(user);
    setIsAuthenticated(true);
    await OfflineStore.saveUserProfile(user);
    await updateServiceWorkerAuthToken(access);
  };

  const logout = async () => {
    window.localStorage.removeItem("ws_access_token");
    window.localStorage.removeItem("ws_refresh_token");
    setUser(null);
    setIsAuthenticated(false);
    await updateServiceWorkerAuthToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
