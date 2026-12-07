import { useEffect, useState } from "react";
import { fetchOrders, updateStatus } from "./ordersApi";
import "./orders.css";

const STATUSES = ["PENDING", "CONTACTED", "COMPLETED", "CANCELLED"];
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2 });

export default function AdminOrders({ onLogout, onUnauthorized, onExit }) {
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");

  const fail = (e) => {
    if (e.response?.status === 401) onUnauthorized();
    else setError(e.response?.data?.error || e.message);
  };
  const load = () =>
    fetchOrders().then((d) => { setOrders(d); setError(""); }).catch(fail);

  useEffect(() => { load(); }, []);

  const change = (id, status) => updateStatus(id, status).then(load).catch(fail);

  const count = (s) => (s === "ALL" ? orders.length : orders.filter((o) => o.status === s).length);
  const shown = filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  return (
    <main className="page">
      <div className="admin-bar">
        <h1 className="page-title">Order requests</h1>
        <div className="admin-actions">
          <button className="btn ghost small" onClick={load}>Refresh</button>
          <button className="btn ghost small" onClick={onExit}>Back to site</button>
          <button className="btn small" onClick={onLogout}>Log out</button>
        </div>
      </div>
      <p className="note">Call each customer to confirm, then update the status.</p>

      <div className="chips" role="group" aria-label="Filter by status">
        {["ALL", ...STATUSES].map((s) => (
          <button key={s} className={`chip ${filter === s ? "on" : ""}`} onClick={() => setFilter(s)}>
            {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()} ({count(s)})
          </button>
        ))}
      </div>

      {error && <div className="error">{error}</div>}
      {!error && !shown.length && <p className="empty">No order requests here yet.</p>}

      {shown.map((o) => (
        <article key={o.id} className={`o-card st-${o.status}`}>
          <div className="o-head">
            <div>
              <span className="o-id">#{o.id}</span>
              <span className="o-name">{o.customerName}</span>
              <p className="meta">
                <a className="tel" href={`tel:${o.contactNumber}`}>{o.contactNumber}</a>
                {" · "}
                {new Date(o.createdAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </div>
            <div className="o-right">
              <span className="o-total">{peso(o.total)}</span>
              <select className="o-select" value={o.status} aria-label={`Status for order ${o.id}`}
                      onChange={(e) => change(o.id, e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button className="btn ghost small" onClick={() => setOpen(open === o.id ? null : o.id)}>
                {open === o.id ? "Hide" : "Details"}
              </button>
            </div>
          </div>

          {open === o.id && (
            <table className="o-table">
              <thead>
                <tr><th>Product</th><th className="r">Qty</th><th className="r">Unit price</th><th className="r">Subtotal</th></tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.productName}</td>
                    <td className="r">{i.quantity}</td>
                    <td className="r">{peso(i.unitPrice)}</td>
                    <td className="r">{peso(i.unitPrice * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </article>
      ))}
    </main>
  );
}