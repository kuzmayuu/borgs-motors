import { useState } from "react";
import { submitOrder } from "./ordersApi";
import "./orders.css";

const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2 });
const PHONE = /^(09|\+639)\d{9}$/;

export default function Checkout({ items, onClear, onBack, onShop }) {
  const [form, setForm] = useState({ customerName: "", contactNumber: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null);

  const total = items.reduce((s, i) => s + i.price * i.qty, 0);

  const validate = () => {
    const e = {};
    if (!items.length) e.items = "Your cart is empty.";
    if (!form.customerName.trim()) e.customerName = "Name is required";
    if (!form.contactNumber.trim()) e.contactNumber = "Contact number is required";
    else if (!PHONE.test(form.contactNumber.trim()))
      e.contactNumber = "Enter a valid PH mobile number (e.g. 09171234567)";
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    try {
      // Only id and quantity are sent. The server reads the real name and price from the products table.
      const order = await submitOrder({
        customerName: form.customerName,
        contactNumber: form.contactNumber,
        items: items.map((i) => ({ productId: i.id, quantity: i.qty })),
      });
      onClear();
      setDone(order);
    } catch (err) {
      setErrors(err);
    } finally {
      setLoading(false);
    }
  };

  if (done)
    return (
      <main className="page">
        <div className="empty-cart">
          <h1 className="page-title">Order request received ✓</h1>
          <p><strong>Reference #{done.id}</strong> · {peso(done.total)}</p>
          <p>
            Thank you, {done.customerName}! One of our branches will contact you at{" "}
            <strong>{done.contactNumber}</strong> to confirm your order.
          </p>
          <button className="btn big" onClick={onShop}>Continue shopping</button>
        </div>
      </main>
    );

  if (!items.length)
    return (
      <main className="page">
        <h1 className="page-title">Checkout</h1>
        <div className="empty-cart">
          <p>Your cart is empty. Add parts or gear to get started.</p>
          <button className="btn big" onClick={onShop}>Browse Products</button>
        </div>
      </main>
    );

  return (
    <main className="page">
      <h1 className="page-title">Checkout</h1>
      <form className="cart-layout" onSubmit={submit} noValidate>
        <section className="card form-card">
          <h2>Your details</h2>

          <div className={`field ${errors.customerName ? "bad" : ""}`}>
            <label htmlFor="customerName">Full name</label>
            <input
              id="customerName"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
            />
            {errors.customerName && <p className="field-error">{errors.customerName}</p>}
          </div>

          <div className={`field ${errors.contactNumber ? "bad" : ""}`}>
            <label htmlFor="contactNumber">Contact number</label>
            <input
              id="contactNumber"
              placeholder="09171234567"
              value={form.contactNumber}
              onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            />
            {errors.contactNumber && <p className="field-error">{errors.contactNumber}</p>}
          </div>

          <p className="note">Payment is not processed online. Our branch will contact you to confirm your order.</p>
          <button type="button" className="link" onClick={onBack}>← Back to cart</button>
        </section>

        <aside className="summary">
          <h2>Order summary</h2>
          {items.map((i) => (
            <div className="sum-item" key={i.id}>
              <span>{i.name}<small>{i.qty} × {peso(i.price)}</small></span>
              <span>{peso(i.price * i.qty)}</span>
            </div>
          ))}
          <div className="sum-row total"><span>Total</span><span>{peso(total)}</span></div>

          {errors.items && <div className="alert">{errors.items}</div>}
          {errors.form && <div className="alert">{errors.form}</div>}

          <button type="submit" className="btn big" disabled={loading}>
            {loading ? "Submitting…" : "Submit order request"}
          </button>
        </aside>
      </form>
    </main>
  );
}