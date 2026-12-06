import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../api";
import ProductCard from "../components/ProductCard";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/products"), api.get("/brands")])
      .then(([p, b]) => { setProducts(p.data); setBrands(b.data); })
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const m = new Map();
    products.forEach((p) => m.set(p.categoryId, p.category));
    return [...m];
  }, [products]);

  // one available product per category first, then fill up to 8
  const spotlight = useMemo(() => {
    const seen = new Set(), pick = [];
    products.forEach((p) => { if (p.available && !seen.has(p.categoryId)) { seen.add(p.categoryId); pick.push(p); } });
    products.forEach((p) => { if (pick.length < 8 && p.available && !pick.includes(p)) pick.push(p); });
    return pick.slice(0, 8);
  }, [products]);

  return (
    <main className="page">
      <section className="hero">
        <p className="hero-kicker">RIDE STRONGER.</p>
        <h1>Borgs Motorcycle Parts &amp; Accessories</h1>
        <p>Trusted quality, expert service and racing performance. Motorcycle repairs, reconditioning and overhaul in Matina Aplaya, Davao City.</p>
        <Link className="btn big hero-btn" to="/products">Browse Products</Link>
      </section>

      <div className="trust">
        <div><strong>Trusted Quality</strong><span>Parts for Honda, Kawasaki, Yamaha, Suzuki and more</span></div>
        <div><strong>Expert Service</strong><span>Repairs, reconditioning and overhaul</span></div>
        <div><strong>Racing Performance</strong><span>Gear up. Ride on.</span></div>
      </div>

      {err && <div className="error"><strong>Could not load products.</strong><br />{err}</div>}
      {loading && <p className="empty">Loading…</p>}

      {brands.length > 0 && (
        <div className="brandbar" role="group" aria-label="Featured brands">
          <span className="brandbar-label">FEATURED BRANDS</span>
          {brands.map((b) => <Link key={b.id} className="bchip" to={`/products?brand=${encodeURIComponent(b.name)}`}>{b.name}</Link>)}
        </div>
      )}

      {categories.length > 0 && (
        <>
          <h2 className="cat-title">Shop by category</h2>
          <div className="chips">
            {categories.map(([id, name]) => <Link key={id} className="chip" to={`/products?category=${id}`}>{name}</Link>)}
          </div>
        </>
      )}

      {spotlight.length > 0 && (
        <>
          <h2 className="cat-title">Featured products</h2>
          <div className="grid">{spotlight.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          <p className="center"><Link className="btn ghost" to="/products">View all featured products →</Link></p>
        </>
      )}
    </main>
  );
}
