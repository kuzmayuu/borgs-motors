import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { peso, specLine } from "../utils";

export const Thumb = ({ p, size = "md" }) => (
  <div className={`thumb thumb-${size}`}>
    {p.image ? <img src={p.image} alt={p.name} /> : <span aria-hidden="true">{p.emoji || "🏍️"}</span>}
  </div>
);

export const Stock = ({ ok }) => <span className={`stock ${ok ? "in" : "out"}`}>{ok ? "Available" : "Out of Stock"}</span>;

export const Stepper = ({ qty, max = 99, onChange }) => (
  <div className="stepper">
    <button type="button" onClick={() => onChange(qty - 1)} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
    <span aria-live="polite">{qty}</span>
    <button type="button" onClick={() => onChange(qty + 1)} disabled={qty >= max} aria-label="Increase quantity">+</button>
  </div>
);

export default function ProductCard({ p }) {
  const { add } = useCart();
  return (
    <article className="card">
      <Link className="card-hit" to={`/products/${p.id}`} aria-label={`View ${p.name}`}>
        <Thumb p={p} />
        {p.brand !== "Generic" && <span className="pill">{p.brand}</span>}
        <h3>{p.name}</h3>
        <p className="meta">{specLine(p)}</p>
        <p className="price">{peso(p.price)}</p>
      </Link>
      <Stock ok={p.available} />
      <button className="btn" disabled={!p.available} onClick={() => add(p)}>{p.available ? "🛒 Add to Cart" : "Out of Stock"}</button>
    </article>
  );
}
