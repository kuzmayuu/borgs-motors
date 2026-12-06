// Talks to the PHP API in XAMPP. Built site: "api/..." (relative). Dev server: "/borgs/api/..." (proxied to Apache).
const BASE = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? "/borgs/api/" : "api/");

export async function api(path) {
  const res = await fetch(BASE + path);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed (" + res.status + ")");
  return data;
}
