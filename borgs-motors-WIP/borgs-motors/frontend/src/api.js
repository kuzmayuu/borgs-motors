import axios from "axios";

// "/api" is proxied to XAMPP by vite.config.js. VITE_API_URL can override it (used for tests / deployment).
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 15000 });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("bm_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    // an expired or invalid login -> clear it so the app sends the user to the login page
    if (err.response && err.response.status === 401 && localStorage.getItem("bm_token")) {
      localStorage.removeItem("bm_token");
      localStorage.removeItem("bm_user");
      window.dispatchEvent(new Event("bm-auth-expired"));
    }
    return Promise.reject(err);
  }
);

/** Turns any axios error into a message a person can read. */
export function errMsg(e) {
  if (e.response && e.response.data && e.response.data.error) return e.response.data.error;
  if (e.code === "ERR_NETWORK" || !e.response) return "Cannot reach the server. Is Apache running in XAMPP?";
  return "Something went wrong (" + e.response.status + ").";
}

export default api;
