import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bm_user")); } catch { return null; }
  });

  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener("bm-auth-expired", expired);
    return () => window.removeEventListener("bm-auth-expired", expired);
  }, []);

  async function login(username, password) {
    const { data } = await api.post("/auth/login", { username, password });
    localStorage.setItem("bm_token", data.token);
    localStorage.setItem("bm_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem("bm_token");
    localStorage.removeItem("bm_user");
    setUser(null);
  }

  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>;
}
