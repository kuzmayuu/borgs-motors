import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errMsg } from "../api";
import { useCart } from "../context/CartContext";
import ProductCard, { Stepper, Stock, Thumb } from "../components/ProductCard";
import { peso } from "../utils";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add, MAX_QTY } = useCart();
  const [p, setP] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState("");

  useEffect(() => {
    setP(null); setErr(""); setQty(1);
    api.get(`/products/${id}`)
      .then(({ data }) => {
        setP(data);
        return api.get("/products", { params: { group: data.partGroupId } }).then((r) => setRelated(r.data.filter((x) => x.id !== data.id).slice(0, 3)));
      })
      .catch((e) => setErr(e.response && e.response.status === 404 ? "This product was not found." : errMsg(e)));
  }, [id]);

  if (err) return <main className="page"><div className="error">{err}</div><Link className="link" to="/products">← Back to products</Link></main>;
  if (!p) return <main className="page"><p className="empty">Loading…</p></main>;

  return (
    <main className="page">
      <button className="link" onClick={() => navigate(-1)}>← Back</button>
      <section className="details">
        <Thumb p={p} size="lg" />
        <div className="info">
          <p className="meta">{p.category} · {p.partGroup}</p>
          <h1>{p.name}</h1>
          <p className="price big">{peso(p.price)}</p>
          <Stock ok={p.available} />
          {p.description && <p className="desc">{p.description}</p>}
          <dl className="specs">
            <dt>Brand</dt><dd>{p.brand}</dd>
            <dt>Category</dt><dd>{p.category}</dd>
            <dt>Part</dt><dd>{p.partGroup}</dd>
            {p.fits && (<><dt>Fits</dt><dd>{p.fits}</dd></>)}
            <dt>Size</dt><dd>{p.size || "—"}</dd>
            <dt>Measurements</dt><dd>{p.measurements || "—"}</dd>
            <dt>Price each</dt><dd>{peso(p.price)}</dd>
            <dt>Total</dt><dd>{peso(p.price * qty)}</dd>
          </dl>
          <div className="buy">
            <Stepper qty={qty} max={MAX_QTY} onChange={(n) => setQty(Math.max(1, Math.min(MAX_QTY, n)))} />
            <button className="btn big" disabled={!p.available} onClick={() => add(p, qty)}>
              {p.available ? `🛒 Add to Cart · ${peso(p.price * qty)}` : "Out of Stock"}
            </button>
          </div>
        </div>
      </section>
      {related.length > 0 && (<>
        <h2 className="section-title">More {p.partGroup}</h2>
        <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
      </>)}
    </main>
  );
}
