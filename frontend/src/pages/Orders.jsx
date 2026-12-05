import { useEffect, useMemo, useState } from "react";
import { getOrders, updateStatus } from "../api/orders.js";
import { peso, formatDate } from "../utils.js";

const STATUSES = ["NEW", "CONTACTED", "COMPLETED", "CANCELLED"];
const LABEL = { NEW: "New", CONTACTED: "Contacted", COMPLETED: "Completed", CANCELLED: "Cancelled" };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch(() => setError("Could not load order requests. Check that the backend is running."))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const term = q.toLowerCase();
    return orders.filter(
      (o) =>
        (!status || o.status === status) &&
        (!term || [o.orderNumber, o.customerName, o.contactNumber].join(" ").toLowerCase().includes(term))
    );
  }, [orders, q, status]);

  async function change(id, next) {
    try {
      const updated = await updateStatus(id, next);
      setOrders((list) => list.map((o) => (o.id === id ? updated : o)));
    } catch {
      setError("Could not update the status.");
    }
  }

  return (
    <>
      <h1>Order requests</h1>
      <p className="lead">Review submitted requests, contact customers, and track each request’s status.</p>

      <div className="tools">
        <input type="search" placeholder="Search by name, number or order no." aria-label="Search orders"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
        </select>
      </div>

      {error && <div className="err" role="alert">{error}</div>}

      <div className="card tbl">
        {loading ? (
          <div className="empty">Loading order requests...</div>
        ) : !rows.length ? (
          <div className="empty">
            <strong>{orders.length ? "No requests match your search." : "No order requests yet."}</strong><br />
            {orders.length ? "Try a different name or status." : "Requests sent from the checkout page will appear here."}
          </div>
        ) : (
          <table>
            <thead>
              <tr><th>Order no.</th><th>Customer</th><th>Total</th><th>Status</th><th>Details</th></tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>
                    <span className="num">{o.orderNumber}</span>
                    <small className="muted">{formatDate(o.createdAt)}</small>
                  </td>
                  <td>
                    <strong>{o.customerName}</strong><br />
                    <a className="tel" href={`tel:${o.contactNumber}`}>{o.contactNumber}</a>
                  </td>
                  <td><span className="price">{peso(o.total)}</span></td>
                  <td>
                    <span className={`badge s-${o.status}`}>{LABEL[o.status]}</span><br />
                    <select className="mini" aria-label={`Change status for ${o.orderNumber}`}
                      value={o.status} onChange={(e) => change(o.id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                    </select>
                  </td>
                  <td>
                    <details>
                      <summary>{o.items.length} item{o.items.length > 1 ? "s" : ""} · {o.fulfillment === "DELIVERY" ? "Delivery" : "Pickup"}</summary>
                      {o.items.map((i, idx) => (
                        <div className="line" key={idx}>
                          <div>{i.name}<small>{i.brand} · {peso(i.unitPrice)} × {i.quantity}</small></div>
                          <span className="price">{peso(i.lineTotal)}</span>
                        </div>
                      ))}
                      {o.address && <p className="note"><strong>Deliver to:</strong> {o.address}</p>}
                      {o.notes && <p className="note"><strong>Notes:</strong> {o.notes}</p>}
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
