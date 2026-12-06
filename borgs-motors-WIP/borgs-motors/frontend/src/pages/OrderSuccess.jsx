import { Link, Navigate, useLocation } from "react-router-dom";
import { peso } from "../utils";

export default function OrderSuccess() {
  const { state } = useLocation();
  const o = state && state.order;
  if (!o) return <Navigate to="/" replace />;
  return (
    <main className="page">
      <div className="success">
        <h1>✅ Order request received</h1>
        <p>Thank you, <strong>{o.customerName}</strong>. We will contact you at <strong>{o.contactNumber}</strong> to confirm your order.</p>
        <p className="orderno">Order number: <strong>{o.orderNo}</strong></p>
        <p className="small">Please keep this number. Prices are the ones at the time of your request.</p>
      </div>
      <table className="table">
        <thead><tr><th>Product</th><th>Size</th><th className="r">Price</th><th className="r">Qty</th><th className="r">Total</th></tr></thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.productId}><td>{i.name}</td><td>{i.size || "—"}</td><td className="r">{peso(i.unitPrice)}</td><td className="r">{i.quantity}</td><td className="r">{peso(i.lineTotal)}</td></tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan="4" className="r"><strong>Total</strong></td><td className="r"><strong>{peso(o.total)}</strong></td></tr></tfoot>
      </table>
      {o.notes && <p className="meta">Your notes: {o.notes}</p>}
      <p><Link className="btn big" to="/products">Continue shopping</Link></p>
    </main>
  );
}
