import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { api } from "./api";
import Checkout from "./orders/Checkout";
import Admin from "./orders/Admin";
import "./styles.css";

export const peso = (n) => "₱" + Number(n).toLocaleString("en-PH");
const MAX_QTY = 99;
const KEY = "borgsCart";

/* ---------------- CART (context + reducer, saved in localStorage) ---------------- */
const loadCart = () => {
  try { const c = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(c) ? c : []; }
  catch { return []; }
};

function cartReducer(state, a) {
  switch (a.type) {
    case "add": {
      const ex = state.find((i) => i.id === a.product.id);
      const qty = a.qty || 1;
      if (ex) return state.map((i) => i.id === ex.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i);
      const { id, name, price, image, emoji, brand, size } = a.product;
      return [...state, { id, name, price, image, emoji, brand, size, qty }];
    }
    case "inc": return state.map((i) => i.id === a.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + 1) } : i);
    case "dec": return state.map((i) => i.id === a.id ? { ...i, qty: Math.max(1, i.qty - 1) } : i);
    case "remove": return state.filter((i) => i.id !== a.id);
    case "clear": return [];
    default: return state;
  }
}

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, [], loadCart);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} }, [items]);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  return <CartCtx.Provider value={{ items, dispatch, count, subtotal }}>{children}</CartCtx.Provider>;
}

/* ---------------- SMALL PIECES ---------------- */
const Thumb = ({ p, size = "md" }) => (
  <div className={`thumb thumb-${size}`}>
    {p.image ? <img src={p.image} alt={p.name} /> : <span aria-hidden="true">{p.emoji}</span>}
  </div>
);
const Stock = ({ ok }) => <span className={`stock ${ok ? "in" : "out"}`}>{ok ? "Available" : "Out of Stock"}</span>;
const QtyStepper = ({ qty, onDec, onInc }) => (
  <div className="stepper">
    <button onClick={onDec} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
    <span aria-live="polite">{qty}</span>
    <button onClick={onInc} disabled={qty >= MAX_QTY} aria-label="Increase quantity">+</button>
  </div>
);
const detail = (p) => [p.size, p.measurements].filter(Boolean).join(" · ");

/* ---------------- HEADER / FOOTER ---------------- */
function Header({ view, go, query, setQuery }) {
  const { count } = useCart();
  return (
    <header className="site-header">
      <div className="topbar"><span>📍 Matina Aplaya, Davao City</span><span>📞 09561506729</span></div>
      <div className="navbar">
        <button className="brand" onClick={() => go("catalog")} aria-label="Borgs Motorcycle home">
          {/* Replace with your logo: <img src="logo.png" alt="Borgs Motorcycle" height="46" /> */}
          <span className="brand-main">Borgs Motorcycle</span>
          <span className="brand-sub">Parts &amp; Accessories</span>
        </button>
        <nav className="links" aria-label="Main">
          <button className={view === "catalog" || view === "details" ? "active" : ""} onClick={() => go("catalog")}>Products</button>
          <button className={view === "cart" || view === "checkout" ? "active" : ""} onClick={() => go("cart")}>Cart</button>
        </nav>
        <div className="search">
          <input value={query} onChange={(e) => { setQuery(e.target.value); go("catalog"); }} placeholder="Search parts, brands, sizes…" aria-label="Search products" />
        </div>
        <button className="cart-btn" onClick={() => go("cart")} aria-label={`Cart, ${count} items`}>🛒<span className="badge">{count}</span></button>
      </div>
    </header>
  );
}

const Footer = () => (
  <footer className="site-footer">
    <strong>Borgs Motorcycle · Parts &amp; Accessories</strong>
    <span>Matina Aplaya, Davao City · 09561506729 · Facebook: Borgs Motor Parts</span>
    <em>GEAR UP. RIDE ON.</em>
  </footer>
);

/* ---------------- CATALOG (featured only, grouped by category and part group) ---------------- */
function ProductCard({ p, onOpen, onAdd }) {
  return (
    <article className="card">
      <button className="card-hit" onClick={() => onOpen(p.id)} aria-label={`View ${p.name}`}>
        <Thumb p={p} />
        <span className="pill">{p.brand}</span>
        <h3>{p.name}</h3>
        <p className="meta">{detail(p)}</p>
        <p className="price">{peso(p.price)}</p>
      </button>
      <Stock ok={p.available} />
      <button className="btn" disabled={!p.available} onClick={() => onAdd(p)}>{p.available ? "🛒 Add to Cart" : "Out of Stock"}</button>
    </article>
  );
}

function Catalog({ products, brands, query, onOpen, onAdd }) {
  const [cat, setCat] = useState("All");
  const [brand, setBrand] = useState("All");
  const [onlyAvail, setOnlyAvail] = useState(false);
  const categories = useMemo(() => [...new Set(products.map((p) => p.category))], [products]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) =>
      (cat === "All" || p.category === cat) &&
      (brand === "All" || p.brand === brand) &&
      (!onlyAvail || p.available) &&
      (!q || [p.name, p.brand, p.category, p.partGroup, p.size, p.measurements, p.description].some((t) => (t || "").toLowerCase().includes(q)))
    );
  }, [products, query, cat, brand, onlyAvail]);

  // category -> part group -> products (keeps the order sent by the API)
  const tree = useMemo(() => {
    const m = new Map();
    list.forEach((p) => {
      if (!m.has(p.category)) m.set(p.category, new Map());
      const g = m.get(p.category);
      if (!g.has(p.partGroup)) g.set(p.partGroup, []);
      g.get(p.partGroup).push(p);
    });
    return [...m].map(([c, g]) => [c, [...g]]);
  }, [list]);

  return (
    <main className="page">
      <section className="hero">
        <p className="hero-kicker">RIDE STRONGER.</p>
        <h1>Featured parts &amp; accessories</h1>
        <p>Top picks for cars and motorcycles, organized by part, with brand, size and measurements.</p>
      </section>

      <div className="brandbar" role="group" aria-label="Featured brands">
        <span className="brandbar-label">FEATURED BRANDS</span>
        {["All", ...brands.map((b) => b.name)].map((b) => (
          <button key={b} className={`bchip ${brand === b ? "on" : ""}`} onClick={() => setBrand(b)}>{b === "All" ? "All brands" : b}</button>
        ))}
      </div>

      <div className="chips" role="group" aria-label="Categories">
        {["All", ...categories].map((c) => (
          <button key={c} className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="filters">
        <label className="check"><input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} /> Available only</label>
        <span className="count">{list.length} product{list.length === 1 ? "" : "s"}</span>
      </div>

      {tree.length === 0 ? <p className="empty">No products match. Try clearing a filter.</p> : tree.map(([c, groups]) => (
        <section key={c}>
          <h2 className="cat-title">{c}</h2>
          {groups.map(([g, items]) => (
            <div key={g}>
              <h3 className="group-title">{g} <small>({items.length})</small></h3>
              <div className="grid">{items.map((p) => <ProductCard key={p.id} p={p} onOpen={onOpen} onAdd={onAdd} />)}</div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}

/* ---------------- PRODUCT DETAILS ---------------- */
function Details({ products, id, onBack, onAdd, onOpen }) {
  const p = products.find((x) => x.id === id);
  const [qty, setQty] = useState(1);
  if (!p) return <main className="page"><p className="empty">Product not found.</p></main>;
  const related = products.filter((x) => x.partGroup === p.partGroup && x.category === p.category && x.id !== p.id).slice(0, 3);
  return (
    <main className="page">
      <button className="link" onClick={onBack}>← Back to products</button>
      <section className="details">
        <Thumb p={p} size="lg" />
        <div className="info">
          <p className="meta">{p.category} · {p.partGroup}</p>
          <h1>{p.name}</h1>
          <p className="price big">{peso(p.price)}</p>
          <Stock ok={p.available} />
          <p className="desc">{p.description}</p>
          <dl className="specs">
            <dt>Brand</dt><dd>{p.brand}</dd>
            <dt>Category</dt><dd>{p.category}</dd>
            <dt>Part</dt><dd>{p.partGroup}</dd>
            <dt>Size</dt><dd>{p.size || "—"}</dd>
            <dt>Measurements</dt><dd>{p.measurements || "—"}</dd>
            <dt>Price each</dt><dd>{peso(p.price)}</dd>
            <dt>Total</dt><dd>{peso(p.price * qty)}</dd>
          </dl>
          <div className="buy">
            <QtyStepper qty={qty} onDec={() => setQty((q) => Math.max(1, q - 1))} onInc={() => setQty((q) => Math.min(MAX_QTY, q + 1))} />
            <button className="btn big" disabled={!p.available} onClick={() => onAdd(p, qty)}>
              {p.available ? `🛒 Add to Cart · ${peso(p.price * qty)}` : "Out of Stock"}
            </button>
          </div>
        </div>
      </section>
      {related.length > 0 && (<>
        <h2 className="section-title">More {p.partGroup}</h2>
        <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} onOpen={onOpen} onAdd={onAdd} />)}</div>
      </>)}
    </main>
  );
}

/* ---------------- SHOPPING CART ---------------- */
function Cart({ onShop, onCheckout }) {
  const { items, dispatch, subtotal, count } = useCart();
  if (items.length === 0)
    return (
      <main className="page">
        <h1 className="page-title">Your cart</h1>
        <div className="empty-cart"><p>Your cart is empty. Add parts or gear to get started.</p><button className="btn big" onClick={onShop}>Browse Products</button></div>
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
                <strong>{i.name}</strong>
                <span className="meta">{[i.brand, i.size].filter(Boolean).join(" · ")} · {peso(i.price)} each</span>
              </div>
              <QtyStepper qty={i.qty} onDec={() => dispatch({ type: "dec", id: i.id })} onInc={() => dispatch({ type: "inc", id: i.id })} />
              <span className="line-total">{peso(i.price * i.qty)}</span>
              <button className="remove" onClick={() => dispatch({ type: "remove", id: i.id })} aria-label={`Remove ${i.name}`}>✕</button>
            </li>
          ))}
        </ul>
        <aside className="summary">
          <h2>Order summary</h2>
          <div className="sum-row"><span>Items</span><span>{count}</span></div>
          <div className="sum-row"><span>Estimated subtotal</span><span>{peso(subtotal)}</span></div>
          <div className="sum-row total"><span>Estimated total</span><span>{peso(subtotal)}</span></div>
          <button className="btn big" onClick={onCheckout}>Proceed to Checkout</button>
          <button className="btn ghost" onClick={onShop}>Continue Shopping</button>
          <button className="link danger" onClick={() => dispatch({ type: "clear" })}>Clear cart</button>
        </aside>
      </div>
    </main>
  );
}

/* ---------------- APP ROOT ---------------- */
function Shell() {
  const [view, setView] = useState("catalog");
  const [productId, setProductId] = useState(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [data, setData] = useState({ products: [], brands: [] });
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const { dispatch, items } = useCart();

  useEffect(() => {
    Promise.all([api("products.php"), api("brands.php")])
      .then(([products, brands]) => { setData({ products, brands }); setStatus("ok"); })
      .catch((e) => { setError(e.message); setStatus("error"); });
  }, []);

  const go = (v) => {
    if (v !== "admin" && window.location.hash === "#admin")
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setView(v);
    window.scrollTo({ top: 0 });
  };
  const open = (id) => { setProductId(id); go("details"); };
  const add = (p, qty = 1) => { dispatch({ type: "add", product: p, qty }); setToast(`${qty > 1 ? qty + " × " : ""}${p.name} added to cart`); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  // Staff open the site with #admin at the end of the address. Nothing on the public site links to it.
  useEffect(() => {
    const check = () => { if (window.location.hash === "#admin") setView("admin"); };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  const checkout = () => go("checkout");

  const gate = status === "loading" ? <p className="empty">Loading products…</p>
    : status === "error" ? <div className="error"><strong>Could not load products.</strong><br />{error}<br />Make sure Apache and MySQL are running in XAMPP and db/borgs_db.sql is imported.</div> : null;

  return (
    <>
      <Header view={view} go={go} query={query} setQuery={setQuery} />
      {(view === "catalog" || view === "details") && gate && <main className="page">{gate}</main>}
      {view === "catalog" && !gate && <Catalog products={data.products} brands={data.brands} query={query} onOpen={open} onAdd={add} />}
      {view === "details" && !gate && <Details key={productId} products={data.products} id={productId} onBack={() => go("catalog")} onAdd={add} onOpen={open} />}
      {view === "cart" && <Cart onShop={() => go("catalog")} onCheckout={checkout} />}
      {view === "checkout" && (
        <Checkout
          items={items}
          onClear={() => dispatch({ type: "clear" })}
          onBack={() => go("cart")}
          onShop={() => go("catalog")}
        />
      )}
      {view === "admin" && <Admin onExit={() => go("catalog")} />}
      <Footer />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

export default function App() { return <CartProvider><Shell /></CartProvider>; }