import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { Stepper, Thumb } from "../components/ProductCard";
import { peso } from "../utils";

export default function Cart() {
  const { items, count, subtotal, setQty, remove, clear, MAX_QTY } = useCart();

  if (items.length === 0)
    return (
      <main className="page">
        <h1 className="page-title">Your cart</h1>
        <div className="empty-cart"><p>Your cart is empty. Add parts or gear to get started.</p><Link className="btn big" to="/products">Browse Products</Link></div>
      </main>
    );

  return (
    <main className="page">
      <h1 className="page-title">Your cart <small>({count} item{count === 1 ? "" : "s"})</small></h1>
      <div className="cart-layout">
        <ul className="cart-list">
          {items.map((i) => (
            <li key={i.id} className="cart-row">
              <Thumb p={i} size="sm" />
              <div className="cart-name">
                <Link to={`/products/${i.id}`}><strong>{i.name}</strong></Link>
                <span className="meta">{[i.brand !== "Generic" && i.brand, i.size].filter(Boolean).join(" · ")} · {peso(i.price)} each</span>
              </div>
              <Stepper qty={i.qty} max={MAX_QTY} onChange={(n) => setQty(i.id, n)} />
              <span className="line-total">{peso(i.price * i.qty)}</span>
              <button className="remove" onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`}>✕</button>
            </li>
          ))}
        </ul>
        <aside className="summary">
          <h2>Order summary</h2>
          <div className="sum-row"><span>Items</span><span>{count}</span></div>
          <div className="sum-row"><span>Estimated subtotal</span><span>{peso(subtotal)}</span></div>
          <div className="sum-row total"><span>Estimated total</span><span>{peso(subtotal)}</span></div>
          <p className="small">Final prices and stock are confirmed when you submit your order request.</p>
          <Link className="btn big" to="/checkout">Proceed to Checkout</Link>
          <Link className="btn ghost" to="/products">Continue Shopping</Link>
          <button className="link danger" onClick={() => window.confirm("Remove everything from your cart?") && clear()}>Clear cart</button>
        </aside>
      </div>
    </main>
  );
}
