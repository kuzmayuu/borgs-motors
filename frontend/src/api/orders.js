const BASE = "/api/orders";

async function request(url, options = {}) {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error("Request failed");
    err.status = res.status;
    err.errors = (data && data.errors) || {};
    throw err;
  }
  return data;
}

export const createOrder = (body) => request(BASE, { method: "POST", body: JSON.stringify(body) });
export const getOrders = () => request(BASE);
export const updateStatus = (id, status) =>
  request(`${BASE}/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
