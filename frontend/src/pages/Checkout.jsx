import { useState } from "react";
import { Link } from "react-router-dom";
import { getCart, saveCart, SAMPLE_CART, cartTotal } from "../data/cart.js";
import { createOrder } from "../api/orders.js";
import { peso } from "../utils.js";

const emptyForm = { customerName: "", contactNumber: "", fulfillment: "PICKUP", address: "", notes: "" };

export default function Checkout() {
  const [cart, setCart] = useState(getCart());
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [order, setOrder] = useState(null);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const changeCart = (next) => { saveCart(next); setCart(next); };

  function validate() {
    const e = {};
    if (form.customerName.trim().length < 2) e.customerName = "Enter your full name.";
    if (!/^(09\d{9}|\+639\d{9})$/.test(form.contactNumber.replace(/[\s-]/g, "")))
      e.contactNumber = "Enter a valid mobile number, like 09561506729.";
    if (form.fulfillment === "DELIVERY" && form.address.trim().length < 5)
      e.address = "Enter the delivery address.";
    if (!cart.length) e.items = "Your cart needs at least one product before you can send a request.";
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      const saved = await createOrder({
        customerName: form.customerName.trim(),
        contactNumber: form.contactNumber.replace(/[\s-]/g, ""),
        fulfillment: form.fulfillment,
        address: form.fulfillment === "DELIVERY" ? form.address.trim() : "",
        notes: form.notes.trim(),
        items: cart.map((i) => ({
          productId: i.id, name: i.name, brand: i.brand, unitPrice: i.price, quantity: i.qty
        }))
      });
      changeCart([]);
      setOrder(saved);
    } catch (err) {
      const fromServer = Object.keys(err.errors || {}).length ? err.errors : null;
      setErrors(fromServer || { form: "Could not send your request. Check that the backend is running and try again." });
    } finally {
      setSending(false);
    }
  }

  if (order) {
    return (
      <section className="card ack">
        <h1>Request sent</h1>
        <p>Thank you, {order.customerName}. We’ll contact you at {order.contactNumber} to confirm your order.</p>
        <span className="num">{order.orderNumber}</span>
        <p className="note">
          Keep this order number for reference. {order.fulfillment === "DELIVERY" ? "Delivery" : "Pickup"} · Estimated total {peso(order.total)}
        </p>
        <p><Link className="btn sec" to="/orders">View order requests</Link></p>
      </section>
    );
  }

  return (
    <>
      <h1>Checkout</h1>
      <p className="lead">Send your order request and the Borgs team will contact you to confirm availability and payment.</p>
      <div className="grid">
        <form className="card" onSubmit={handleSubmit} noValidate>
          <h2>Your details</h2>

          <div className="f">
            <label htmlFor="name">Full name</label>
            <input id="name" autoComplete="name" className={errors.customerName ? "bad" : ""}
              value={form.customerName} onChange={(e) => update("customerName", e.target.value)} />
            <div className="err">{errors.customerName}</div>
          </div>

          <div className="f">
            <label htmlFor="contact">Contact number</label>
            <input id="contact" inputMode="tel" autoComplete="tel" placeholder="09XXXXXXXXX"
              className={errors.contactNumber ? "bad" : ""}
              value={form.contactNumber} onChange={(e) => update("contactNumber", e.target.value)} />
            <div className="err">{errors.contactNumber}</div>
          </div>

          <div className="f">
            <label>How will you get your order?</label>
            <div className="seg">
              {["PICKUP", "DELIVERY"].map((value) => (
                <label key={value}>
                  <input type="radio" name="fulfillment" value={value}
                    checked={form.fulfillment === value} onChange={() => update("fulfillment", value)} />
                  {value === "PICKUP" ? "Pickup" : "Delivery"}
                </label>
              ))}
            </div>
          </div>

          {form.fulfillment === "DELIVERY" && (
            <div className="f">
              <label htmlFor="address">Delivery address</label>
              <textarea id="address" rows="2" className={errors.address ? "bad" : ""}
                value={form.address} onChange={(e) => update("address", e.target.value)} />
              <div className="err">{errors.address}</div>
            </div>
          )}

          <div className="f">
            <label htmlFor="notes">Notes (optional)</label>
            <textarea id="notes" rows="2" placeholder="Motorcycle model, preferred time to be contacted"
              value={form.notes} onChange={(e) => update("notes", e.target.value)} />
          </div>

          <div className="err">{errors.items}</div>
          <div className="err">{errors.form}</div>
          <button className="btn" type="submit" disabled={sending}>
            {sending ? "Sending..." : "Send order request"}
          </button>
          <p className="note">No payment is taken here. Prices are saved as shown at the time of your request.</p>
        </form>

        <aside className="card">
          <h2>Order summary</h2>
          {cart.length ? (
            cart.map((i) => (
              <div className="line" key={i.id}>
                <div>
                  <strong>{i.name}</strong>
                  <small>{i.brand} · {peso(i.price)} × {i.qty}</small>
                </div>
                <span className="price">{peso(i.price * i.qty)}</span>
              </div>
            ))
          ) : (
            <div className="empty">
              <strong>Your cart is empty.</strong><br />
              Add at least one product before sending an order request.
            </div>
          )}
          <div className="total">
            <span>Estimated total</span>
            <span className="price">{peso(cartTotal(cart))}</span>
          </div>
          <p className="demo">
            Demo tools (until Go’s cart is connected):
            <button type="button" onClick={() => changeCart(SAMPLE_CART)}>Load sample cart</button>
            <button type="button" onClick={() => changeCart([])}>Empty the cart</button>
          </p>
        </aside>
      </div>
    </>
  );
}
