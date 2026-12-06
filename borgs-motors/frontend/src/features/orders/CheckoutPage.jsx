import { useState } from "react";
import { Link } from "react-router-dom";
import { getCart, clearCart, cartTotal, peso } from "./cart";
import { submitOrder } from "./api";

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
        setErrors({ form: `Server error ${err.status}: ${err.error || err.message || "see the backend terminal"}` });
      else setErrors({ form: "Could not reach the server. Is the backend running on port 8080?" });
    } finally {
      setLoading(false);
    }
  };

  if (done)
    return (
      <div style={{ maxWidth: 560, margin: "2rem auto", padding: 16 }}>
        <h2>Order request received ✅</h2>
        <p>
          Reference #{done.id}. Thank you, {done.customerName}! We will contact
          you at {done.contactNumber} to confirm your order.
        </p>
        <Link to="/">Back to home</Link>
      </div>
    );

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 560, margin: "2rem auto", padding: 16 }}>
      <h2>Checkout</h2>

      <label>Full name</label>
      <input
        value={form.customerName}
        onChange={(e) => setForm({ ...form, customerName: e.target.value })}
        style={{ width: "100%" }}
      />
      {errors.customerName && <p style={{ color: "crimson" }}>{errors.customerName}</p>}

      <label>Contact number</label>
      <input
        value={form.contactNumber}
        placeholder="09171234567"
        onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
        style={{ width: "100%" }}
      />
      {errors.contactNumber && <p style={{ color: "crimson" }}>{errors.contactNumber}</p>}

      <h3>Order summary</h3>
      {errors.items && <p style={{ color: "crimson" }}>{errors.items}</p>}
      <table width="100%">
        <thead>
          <tr>
            <th align="left">Product</th>
            <th>Qty</th>
            <th align="right">Price</th>
            <th align="right">Total</th>
          </tr>
        </thead>
        <tbody>
          {cart.map((i) => (
            <tr key={i.productId}>
              <td>{i.name}</td>
              <td align="center">{i.quantity}</td>
              <td align="right">{peso(i.price)}</td>
              <td align="right">{peso(i.price * i.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 style={{ textAlign: "right" }}>Total: {peso(cartTotal(cart))}</h3>

      {errors.form && <p style={{ color: "crimson" }}>{errors.form}</p>}
      <button type="submit" disabled={loading}>
        {loading ? "Submitting..." : "Submit order request"}
      </button>
    </form>
  );
}