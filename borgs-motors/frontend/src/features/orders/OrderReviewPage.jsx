import { useEffect, useState } from "react";
import { fetchOrders, updateStatus } from "./api";
import { peso } from "./cart";
import "./orders.css";

const STATUSES = ["PENDING", "CONTACTED", "COMPLETED", "CANCELLED"];

export default function OrderReviewPage() {
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState("ALL");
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

  const counts = STATUSES.reduce(
    (acc, s) => ({ ...acc, [s]: orders.filter((o) => o.status === s).length }),
    { ALL: orders.length }
  );
  const shown = filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="bm-page">
      <div className="bm-head">
        <div>
          <h1 className="bm-title">Order requests</h1>
          <p className="bm-sub">Call each customer to confirm, then update the status.</p>
        </div>
        <button className="bm-btn bm-btn-secondary bm-btn-sm" onClick={load}>Refresh</button>
      </div>

      <div className="bm-chips">
        {["ALL", ...STATUSES].map((s) => (
          <button
            key={s}
            className={`bm-chip ${filter === s ? "is-active" : ""}`}
            onClick={() => setFilter(s)}
          >
            {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
            <span className="bm-num">{counts[s]}</span>
          </button>
        ))}
      </div>

      {error && <div className="bm-alert">{error}</div>}
      {!error && !shown.length && <div className="bm-empty">No order requests here yet.</div>}

      {shown.map((o) => (
        <div key={o.id} className={`bm-order st-${o.status}`}>
          <div className="bm-order-head">
            <div>
              <span className="bm-order-id">#{o.id}</span>
              <span className="bm-order-name">{o.customerName}</span>
              <div className="bm-order-meta">
                <a className="bm-phone" href={`tel:${o.contactNumber}`}>{o.contactNumber}</a>
                {" · "}
                {new Date(o.createdAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
              </div>
            </div>

            <div className="bm-order-right">
              <span className="bm-num">{peso(total(o))}</span>
              <select
                className="bm-select"
                value={o.status}
                onChange={(e) => change(o.id, e.target.value)}
                aria-label={`Status for order ${o.id}`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                className="bm-btn bm-btn-secondary bm-btn-sm"
                onClick={() => setOpen(open === o.id ? null : o.id)}
              >
                {open === o.id ? "Hide" : "Details"}
              </button>
            </div>
          </div>

          {open === o.id && (
            <div className="bm-table-wrap">
              <table className="bm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="r">Qty</th>
                    <th className="r">Unit price</th>
                    <th className="r">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {o.items.map((i) => (
                    <tr key={i.id}>
                      <td>{i.productName}</td>
                      <td className="r bm-num">{i.quantity}</td>
                      <td className="r bm-num">{peso(i.unitPrice)}</td>
                      <td className="r bm-num">{peso(i.unitPrice * i.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}