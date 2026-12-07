import axios from "axios";

// Same base URL Go uses for products.php. Change it here if his differs.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost/borgs-api",
  headers: { "Content-Type": "application/json" },
});

// Turns an Axios error into what CheckoutPage expects.
const toError = (e) => {
  const d = e.response?.data;
  if (d?.errors) return d.errors;                                   // field errors (422)
  if (e.response) return { status: e.response.status, error: d?.error };
  return {};                                                        // server unreachable
};

export const submitOrder = (payload) =>
  api.post("/orders.php", payload).then((r) => r.data).catch((e) => { throw toError(e); });

export const fetchOrders = () => api.get("/orders.php").then((r) => r.data);

export const updateStatus = (id, status) =>
  api.patch("/orders.php", { status }, { params: { id } }).then((r) => r.data);