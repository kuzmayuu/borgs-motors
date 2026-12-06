const API = (import.meta.env.VITE_API_URL ?? "http://localhost:8080") + "/api/orders";

export async function submitOrder(payload) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw data;
  return data;
}

export const fetchOrders = async () => {
  const res = await fetch(API);
  if (!res.ok) throw new Error(`Server returned ${res.status}`);
  return res.json();
};

export const updateStatus = (id, status) =>
  fetch(`${API}/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  }).then((r) => r.json());