import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { errMsg } from "../api";
import ProductCard from "../components/ProductCard";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const brand = params.get("brand") || "";
  const [onlyAvail, setOnlyAvail] = useState(false);
  const [all, setAll] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([api.get("/products"), api.get("/brands")])
      .then(([p, b]) => { setAll(p.data); setBrands(b.data); })
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);

  const setParam = (k, v) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v); else n.delete(k);
    setParams(n);
  };

  const categories = useMemo(() => {
    const m = new Map();
    all.forEach((p) => m.set(String(p.categoryId), p.category));
    return [...m];
  }, [all]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter((p) =>
      (!category || String(p.categoryId) === category) &&
      (!brand || p.brand === brand) &&
      (!onlyAvail || p.available) &&
      (!s || [p.name, p.brand, p.category, p.partGroup, p.size, p.measurements, p.fits].some((t) => (t || "").toLowerCase().includes(s)))
    );
  }, [all, q, category, brand, onlyAvail]);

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
      <h1 className="page-title">Featured products</h1>

      {brands.length > 0 && (
        <div className="brandbar" role="group" aria-label="Featured brands">
          <span className="brandbar-label">FEATURED BRANDS</span>
          <button className={`bchip ${!brand ? "on" : ""}`} onClick={() => setParam("brand", "")}>All brands</button>
          {brands.map((b) => (
            <button key={b.id} className={`bchip ${brand === b.name ? "on" : ""}`} onClick={() => setParam("brand", b.name)}>{b.name}</button>
          ))}
        </div>
      )}

      <div className="chips" role="group" aria-label="Categories">
        <button className={`chip ${!category ? "on" : ""}`} onClick={() => setParam("category", "")}>All</button>
        {categories.map(([id, name]) => (
          <button key={id} className={`chip ${category === id ? "on" : ""}`} onClick={() => setParam("category", id)}>{name}</button>
        ))}
      </div>

      <div className="filters">
        <label className="check"><input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} /> Available only</label>
        {q && <span className="meta">Search: “{q}” <button className="link" onClick={() => setParam("q", "")}>clear</button></span>}
        <span className="count">{list.length} product{list.length === 1 ? "" : "s"}</span>
      </div>

      {err && <div className="error"><strong>Could not load products.</strong><br />{err}</div>}
      {loading && <p className="empty">Loading products…</p>}
      {!loading && !err && tree.length === 0 && <p className="empty">No products match. Try clearing a filter.</p>}

      {tree.map(([c, groups]) => (
        <section key={c}>
          <h2 className="cat-title">{c}</h2>
          {groups.map(([g, items]) => (
            <div key={g}>
              <h3 className="group-title">{g} <small>({items.length})</small></h3>
              <div className="grid">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
