import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../api";
import { STATUS, fmtDate, peso } from "../utils";

export default function AdminOrders() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setErr("");
    api.get("/orders", { params: { status, q: term, page } })
      .then((r) => setData(r.data))
      .catch((e) => setErr(errMsg(e)));
  }, [status, term, page]);

  const tabs = [["", "All"], ["new", "New"], ["contacted", "Contacted"], ["completed", "Completed"], ["cancelled", "Cancelled"]];
  const count = (k) => (data ? (k === "" ? Object.values(data.counts).reduce((a, b) => a + b, 0) : data.counts[k]) : "…");

  return (
    <>
      <div className="chips">
        {tabs.map(([k, label]) => (
          <button key={k} className={`chip ${status === k ? "on" : ""}`} onClick={() => { setStatus(k); setPage(1); }}>{label} ({count(k)})</button>
        ))}
      </div>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); setPage(1); }}>
        <label>Search order no., name or number <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="BM-… / name / 09…" /></label>
        <button className="btn">Search</button>
        {term && <button type="button" className="link" onClick={() => { setQ(""); setTerm(""); setPage(1); }}>clear</button>}
      </form>
      {err && <div className="error">{err}</div>}
      {data && data.items.length === 0 && <p className="empty">No orders found.</p>}
      {data && data.items.length > 0 && (
        <div className="tablewrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Contact</th><th className="r">Pieces</th><th className="r">Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {data.items.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.orderNo}</strong></td><td>{fmtDate(o.createdAt)}</td><td>{o.customerName}</td><td>{o.contactNumber}</td>
                  <td className="r">{o.pieces}</td><td className="r">{peso(o.total)}</td>
                  <td><span className={`status s-${o.status}`}>{STATUS[o.status]}</span></td>
                  <td><Link className="link" to={`/admin/orders/${o.id}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="pager">
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </>
  );
}
