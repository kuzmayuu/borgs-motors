import { useState } from "react";
import { Link } from "react-router-dom";
import { getCart, clearCart, cartTotal, peso } from "./cart";
import { submitOrder } from "./api";
import "./orders.css";

export default function CheckoutPage() {
  const [cart] = useState(getCart());
  const [form, setForm] = useState({ customerName: "", contactNumber: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null);

  const validate = () => {
    const e = {};
    if (!cart.length) e.items = "Your cart is empty. Add at least one product.";
    if (!form.customerName.trim()) e.customerName = "Name is required";
    if (!form.contactNumber.trim()) e.contactNumber = "Contact number is required";
    else if (!/^(09|\+639)\d{9}$/.test(form.contactNumber.trim()))
      e.contactNumber = "Enter a valid PH mobile number (e.g. 09171234567)";
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      const order = await submitOrder({
        ...form,
        items: cart.map((i) => ({
          productId: i.productId,
          productName: i.name,
          unitPrice: i.price,
          quantity: i.quantity,
        })),
      });
      clearCart();
      setDone(order);
    } catch (err) {
      const hasFieldErrors = err && (err.customerName || err.contactNumber || err.items);
      if (hasFieldErrors) setErrors(err);
      else if (err && err.status)
        setErrors({ form: `Server error ${err.status}: ${err.error || err.message || "please try again"}` });
      else setErrors({ form: "Could not reach the server. Is the backend running on port 8080?" });
    } finally {
      setLoading(false);
    }
  };

  if (done)
    return (
      <div className="bm-page">
        <div className="bm-card bm-success">
          <div className="bm-check">✓</div>
          <div className="bm-card-title">Order request received</div>
          <div className="bm-ref">Reference #{done.id}</div>
          <p>
            Thank you, {done.customerName}! One of our branches will contact you at{" "}
            <strong>{done.contactNumber}</strong> to confirm your order.
          </p>
          <div className="bm-actions">
            <Link to="/" className="bm-btn bm-btn-primary">Back to home</Link>
            <Link to="/products" className="bm-btn bm-btn-secondary">Browse products</Link>
          </div>
        </div>
      </div>
    );

  return (
    <div className="bm-page">
      <h1 className="bm-title">Checkout</h1>
      <p className="bm-sub">Send your order request and our branch will contact you to confirm it.</p>

      <form onSubmit={handleSubmit} noValidate className="bm-grid">
        <section className="bm-card">
          <div className="bm-card-title">Your details</div>

          <div className="bm-field">
            <label htmlFor="customerName">Full name</label>
            <input
              id="customerName"
              className={`bm-input ${errors.customerName ? "is-error" : ""}`}
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
            />
            {errors.customerName && <p className="bm-error">{errors.customerName}</p>}
          </div>

          <div className="bm-field">
            <label htmlFor="contactNumber">Contact number</label>
            <input
              id="contactNumber"
              className={`bm-input ${errors.contactNumber ? "is-error" : ""}`}
              value={form.contactNumber}
              placeholder="09171234567"
              onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            />
            {errors.contactNumber && <p className="bm-error">{errors.contactNumber}</p>}
          </div>

          <p className="bm-note">
            Payment is not processed online. Our branch will confirm your order by phone.
          </p>
        </section>

        <section className="bm-card">
          <div className="bm-card-title">Order summary</div>

          {errors.items && <div className="bm-alert">{errors.items}</div>}

          {cart.length === 0 ? (
            <Link to="/products" className="bm-btn bm-btn-secondary">Browse products</Link>
          ) : (
            cart.map((i) => (
              <div className="bm-line" key={i.productId}>
                <div>
                  <div className="bm-line-name">{i.name}</div>
                  <div className="bm-line-meta">{i.quantity} × {peso(i.price)}</div>
                </div>
                <div className="bm-num">{peso(i.price * i.quantity)}</div>
              </div>
            ))
          )}

          <div className="bm-total">
            <span>Total</span>
            <span className="bm-num">{peso(cartTotal(cart))}</span>
          </div>

          {errors.form && <div className="bm-alert">{errors.form}</div>}

          <button type="submit" className="bm-btn bm-btn-primary bm-btn-block" disabled={loading}>
            {loading ? "Submitting..." : "Submit order request"}
          </button>
        </section>
      </form>
    </div>
  );
}