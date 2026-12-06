import { useEffect, useState } from "react";
import { fetchOrders, updateStatus } from "./api";
import { peso } from "./cart";

const STATUSES = ["PENDING", "CONTACTED", "COMPLETED", "CANCELLED"];

export default function OrderReviewPage() {
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    fetchOrders()
      .then((data) => {
        setOrders(data);
        setError("");
      })
      .catch((e) => setError(`Could not load orders: ${e.message}`));

  useEffect(() => {
    load();
  }, []);

  const total = (o) => o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const change = async (id, status) => {
    await updateStatus(id, status);
    load();
  };

  return (
    <div style={{ maxWidth: 900, margin: "2rem auto", padding: 16 }}>
      <h2>
        Order Requests <button onClick={load}>Refresh</button>
      </h2>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {!error && !orders.length && <p>No order requests yet.</p>}
      {orders.map((o) => (
        <div
          key={o.id}
          style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12, marginBottom: 10 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong>#{o.id} · {o.customerName}</strong>
              <br />
              <a href={`tel:${o.contactNumber}`}>{o.contactNumber}</a> ·{" "}
              {new Date(o.createdAt).toLocaleString()}
            </div>
            <div>
              <strong>{peso(total(o))}</strong>{" "}
              <select value={o.status} onChange={(e) => change(o.id, e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>{" "}
              <button onClick={() => setOpen(open === o.id ? null : o.id)}>
                {open === o.id ? "Hide" : "Details"}
              </button>
            </div>
          </div>

          {open === o.id && (
            <table width="100%" style={{ marginTop: 8 }}>
              <thead>
                <tr>
                  <th align="left">Product</th>
                  <th>Qty</th>
                  <th align="right">Unit price</th>
                  <th align="right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.productName}</td>
                    <td align="center">{i.quantity}</td>
                    <td align="right">{peso(i.unitPrice)}</td>
                    <td align="right">{peso(i.unitPrice * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
}