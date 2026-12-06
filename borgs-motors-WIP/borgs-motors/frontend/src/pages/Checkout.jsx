import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errMsg } from "../api";
import { useCart } from "../context/CartContext";
import { peso, validPhone } from "../utils";

export default function Checkout() {
  const { items, subtotal, clear, remove, setQty } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({ customerName: "", contactNumber: "", notes: "" });
  const [errors, setErrors] = useState({});
  const [problems, setProblems] = useState([]);
  const [serverErr, setServerErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (items.length === 0)
    return (
      <main className="page">
        <h1 className="page-title">Checkout</h1>
        <div className="empty-cart"><p>Your cart is empty, so there is nothing to check out.</p><Link className="btn big" to="/products">Browse Products</Link></div>
      </main>
    );

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = {};
    if (form.customerName.trim().length < 2) v.customerName = "Please enter your full name.";
    if (!validPhone(form.contactNumber)) v.contactNumber = "Enter a valid contact number, for example 09561506729.";
    setErrors(v); setProblems([]); setServerErr("");
    if (Object.keys(v).length) return;

    setBusy(true);
    try {
      const { data } = await api.post("/orders", { ...form, items: items.map((i) => ({ productId: i.id, quantity: i.qty })) });
      clear();
      navigate("/order-success", { state: { order: data }, replace: true });
    } catch (err) {
      const d = err.response && err.response.data;
      if (d && d.fields) setErrors(d.fields);
      else if (d && d.problems) setProblems(d.problems);
      else setServerErr(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const fix = (p) => {
    const m = p.message.match(/Only (\d+) left/);
    if (m) setQty(p.productId, Number(m[1])); else remove(p.productId);
    setProblems((list) => list.filter((x) => x.productId !== p.productId));
  };

  return (
    <main className="page">
      <h1 className="page-title">Checkout</h1>
      <p className="meta">Send us your order request. We will contact you to confirm availability, payment and pick-up. No payment is taken online.</p>

      {problems.length > 0 && (
        <div className="error" role="alert">
          <strong>Some items in your cart cannot be ordered:</strong>
          <ul className="plain">
            {problems.map((p) => (
              <li key={p.productId}>{p.name}: {p.message}{" "}
                <button className="link" onClick={() => fix(p)}>{/Only \d+ left/.test(p.message) ? "Set to available quantity" : "Remove from cart"}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {serverErr && <div className="error" role="alert">{serverErr}</div>}
      {errors.items && <div className="error" role="alert">{errors.items}</div>}

      <div className="cart-layout">
        <form className="formbox" onSubmit={submit} noValidate>
          <label className="field">Full name *
            <input value={form.customerName} onChange={set("customerName")} maxLength={100} autoComplete="name" aria-invalid={!!errors.customerName} />
            {errors.customerName && <span className="error-text">{errors.customerName}</span>}
          </label>
          <label className="field">Contact number *
            <input value={form.contactNumber} onChange={set("contactNumber")} maxLength={20} inputMode="tel" placeholder="09XX XXX XXXX" autoComplete="tel" aria-invalid={!!errors.contactNumber} />
            {errors.contactNumber && <span className="error-text">{errors.contactNumber}</span>}
          </label>
          <label className="field">Notes (optional)
            <textarea value={form.notes} onChange={set("notes")} maxLength={500} rows={3} placeholder="Motorcycle model, pick-up day, questions…" />
          </label>
          <button className="btn big" disabled={busy}>{busy ? "Sending…" : "Submit Order Request"}</button>
        </form>

        <aside className="summary">
          <h2>Order summary</h2>
          {items.map((i) => (
            <div className="sum-row" key={i.id}><span>{i.qty} × {i.name}{i.size ? ` (${i.size})` : ""}</span><span>{peso(i.price * i.qty)}</span></div>
          ))}
          <div className="sum-row total"><span>Estimated total</span><span>{peso(subtotal)}</span></div>
          <Link className="btn ghost" to="/cart">Edit cart</Link>
        </aside>
      </div>
    </main>
  );
}
