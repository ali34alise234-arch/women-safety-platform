import { createContext, useContext, useEffect, useState } from "react";
import OfflineStore from "../services/offlineStore";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("ws_theme");
    if (saved) {
      setTheme(saved);
      return;
    }
    OfflineStore.getSetting("theme").then((value) => {
      if (value) {
        setTheme(value);
      }
    });
  }, []);

  const toggleTheme = async () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem("ws_theme", nextTheme);
    await OfflineStore.saveSetting("theme", nextTheme);
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
