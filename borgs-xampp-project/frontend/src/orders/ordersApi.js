import axios from "axios";

// Same base URL as Go's api.js: built site -> "api/", dev server -> "/borgs/api/" (proxied to Apache).
const BASE = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? "/borgs/api/" : "api/");
const http = axios.create({ baseURL: BASE, headers: { "Content-Type": "application/json" } });

/* ---------- admin token (kept in this browser tab only) ---------- */
const TOKEN_KEY = "borgsAdminToken";
export const isLoggedIn = () => !!sessionStorage.getItem(TOKEN_KEY);
export const forgetToken = () => sessionStorage.removeItem(TOKEN_KEY);

http.interceptors.request.use((config) => {
  const t = sessionStorage.getItem(TOKEN_KEY);
  if (t) config.headers["X-Admin-Token"] = t;
  return config;
});

/* ---------- customers: place an order (public) ---------- */
export const submitOrder = (payload) =>
  http.post("orders.php", payload).then((r) => r.data).catch((e) => {
    const d = e.response?.data;
    if (d?.errors) throw d.errors;                 // field errors
    if (d?.error) throw { form: d.error };
    throw { form: "Could not reach the server. Is XAMPP Apache running?" };
  });

/* ---------- admin only ---------- */
export const login = (username, password) =>
  http.post("auth.php", { username, password }).then((r) => {
    sessionStorage.setItem(TOKEN_KEY, r.data.token);
    return r.data;
  });

export const checkSession = () => http.get("auth.php").then((r) => r.data);

export const logout = () =>
  http.delete("auth.php").catch(() => {}).finally(forgetToken);

export const fetchOrders = () => http.get("orders.php").then((r) => r.data);

export const updateStatus = (id, status) =>
  http.patch("orders.php", { status }, { params: { id } }).then((r) => r.data);