import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errMsg } from "../api";
import { STATUS, fmtDate, peso } from "../utils";

const NEXT = {
  new: [["contacted", "Mark as contacted"], ["completed", "Complete (deduct stock)"], ["cancelled", "Cancel order"]],
  contacted: [["completed", "Complete (deduct stock)"], ["cancelled", "Cancel order"]],
  completed: [], cancelled: [],
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [o, setO] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setO(null); setErr("");
    api.get(`/orders/${id}`).then((r) => setO(r.data)).catch((e) => setErr(e.response && e.response.status === 404 ? "Order not found." : errMsg(e)));
  }, [id]);

  const change = async (status, label) => {
    if (busy || !window.confirm(`${label}?`)) return;
    setBusy(true); setErr("");
    try { setO((await api.patch(`/orders/${id}/status`, { status })).data); }
    catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  };

  if (!o && err) return <><div className="error">{err}</div><Link className="link" to="/admin">← Back to orders</Link></>;
  if (!o) return <p className="empty">Loading…</p>;

  return (
    <>
      <Link className="link" to="/admin">← Back to orders</Link>
      <h2 className="cat-title">{o.orderNo} <span className={`status s-${o.status}`}>{STATUS[o.status]}</span></h2>
      {err && <div className="error" role="alert">{err}</div>}
      <dl className="specs">
        <dt>Customer</dt><dd>{o.customerName}</dd>
        <dt>Contact</dt><dd><a className="link" href={`tel:${o.contactNumber}`}>{o.contactNumber}</a></dd>
        <dt>Requested</dt><dd>{fmtDate(o.createdAt)}</dd>
        <dt>Notes</dt><dd>{o.notes || "—"}</dd>
      </dl>
      <div className="tablewrap">
        <table className="table">
          <thead><tr><th>Product</th><th>Brand</th><th>Size</th><th className="r">Price (at request)</th><th className="r">Qty</th><th className="r">Total</th></tr></thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.productId}><td>{i.name}</td><td>{i.brand}</td><td>{i.size || "—"}</td><td className="r">{peso(i.unitPrice)}</td><td className="r">{i.quantity}</td><td className="r">{peso(i.lineTotal)}</td></tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan="5" className="r"><strong>Total</strong></td><td className="r"><strong>{peso(o.total)}</strong></td></tr></tfoot>
        </table>
      </div>
      <div className="actions">
        {NEXT[o.status].map(([s, label]) => (
          <button key={s} className={`btn ${s === "cancelled" ? "ghost" : ""}`} disabled={busy} onClick={() => change(s, label)}>{label}</button>
        ))}
        {NEXT[o.status].length === 0 && <span className="meta">This order is {o.status} and cannot be changed.</span>}
      </div>
    </>
  );
}
