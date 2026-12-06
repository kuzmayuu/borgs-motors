import { useEffect, useState } from "react";
import api, { errMsg } from "../api";
import { peso } from "../utils";

const EMPTY = { name: "", brand: "", categoryId: "", partGroupId: "", fits: "", size: "", measurements: "", price: "", stock: "0", featured: false, active: true, description: "", emoji: "" };

export default function AdminProducts() {
  const [data, setData] = useState(null);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [featured, setFeatured] = useState("");
  const [page, setPage] = useState(1);
  const [err, setErr] = useState("");
  const [edit, setEdit] = useState(null);   // null = closed, {id?, ...form}
  const [fieldErr, setFieldErr] = useState({});
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => { api.get("/admin/categories").then((r) => setCats(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  useEffect(() => {
    api.get("/admin/products", { params: { q: term, featured, page } }).then((r) => setData(r.data)).catch((e) => setErr(errMsg(e)));
  }, [term, featured, page, reload]);

  const groups = (cats.find((c) => String(c.id) === String(edit && edit.categoryId)) || { groups: [] }).groups;
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value, ...(k === "categoryId" ? { partGroupId: "" } : {}) });

  const open = (p) => {
    setFieldErr({}); setErr("");
    setEdit(p ? { id: p.id, name: p.name, brand: p.brand, categoryId: p.categoryId, partGroupId: p.partGroupId, fits: p.fits || "", size: p.size || "", measurements: p.measurements || "",
      price: String(p.price), stock: String(p.stock), featured: p.featured, active: p.active, description: p.description || "", emoji: p.emoji || "" } : { ...EMPTY });
  };

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setFieldErr({}); setErr("");
    const body = { ...edit, categoryId: Number(edit.categoryId), partGroupId: Number(edit.partGroupId) };
    try {
      if (edit.id) await api.put(`/admin/products/${edit.id}`, body); else await api.post("/admin/products", body);
      setEdit(null); setReload((n) => n + 1);
    } catch (e2) {
      if (e2.response && e2.response.data && e2.response.data.fields) setFieldErr(e2.response.data.fields); else setErr(errMsg(e2));
    } finally { setSaving(false); }
  };

  const F = ({ k, label, ...rest }) => (
    <label className="field">{label}
      <input value={edit[k]} onChange={set(k)} aria-invalid={!!fieldErr[k]} {...rest} />
      {fieldErr[k] && <span className="error-text">{fieldErr[k]}</span>}
    </label>
  );

  return (
    <>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); setPage(1); }}>
        <label>Search <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="name, brand, size…" /></label>
        <label>Show <select value={featured} onChange={(e) => { setFeatured(e.target.value); setPage(1); }}>
          <option value="">All products</option><option value="1">Featured (on website)</option><option value="0">Not featured</option></select></label>
        <button className="btn">Search</button>
        <button type="button" className="btn ghost" onClick={() => open(null)}>+ Add product</button>
        {data && <span className="count">{data.total} products</span>}
      </form>
      {err && !edit && <div className="error">{err}</div>}
      {data && (
        <div className="tablewrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Brand</th><th>Category / part</th><th>Size</th><th className="r">Price</th><th className="r">Stock</th><th>Website</th><th></th></tr></thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id} className={p.active ? "" : "dim"}>
                  <td>{p.name}</td><td>{p.brand}</td><td>{p.category} / {p.partGroup}</td><td>{p.size || "—"}</td>
                  <td className="r">{peso(p.price)}</td><td className={`r ${p.stock === 0 ? "lowstock" : ""}`}>{p.stock}</td>
                  <td>{p.featured ? "Featured" : "Hidden"}{p.active ? "" : " (inactive)"}</td>
                  <td><button className="link" onClick={() => open(p)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="pager">
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}

      {edit && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Product form">
          <form className="modalbox" onSubmit={save} noValidate>
            <h2>{edit.id ? "Edit product" : "Add product"}</h2>
            {err && <div className="error" role="alert">{err}</div>}
            <F k="name" label="Product name *" maxLength={160} />
            <div className="two">
              <F k="brand" label="Brand * (type Generic if none)" maxLength={60} />
              <F k="fits" label="Fits (motorcycle make)" maxLength={40} />
            </div>
            <div className="two">
              <label className="field">Category *
                <select value={edit.categoryId} onChange={set("categoryId")}>
                  <option value="">Select…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">Part group *
                <select value={edit.partGroupId} onChange={set("partGroupId")} aria-invalid={!!fieldErr.partGroupId}>
                  <option value="">Select…</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                {fieldErr.partGroupId && <span className="error-text">{fieldErr.partGroupId}</span>}
              </label>
            </div>
            <div className="two">
              <F k="size" label="Size" maxLength={60} />
              <F k="measurements" label="Measurements" maxLength={120} />
            </div>
            <div className="two">
              <F k="price" label="Price (₱) *" inputMode="decimal" />
              <F k="stock" label="Stock *" inputMode="numeric" />
            </div>
            <F k="description" label="Description" maxLength={500} />
            <div className="two">
              <label className="check"><input type="checkbox" checked={edit.featured} onChange={set("featured")} /> Featured (show on website)</label>
              <label className="check"><input type="checkbox" checked={edit.active} onChange={set("active")} /> Active (can be ordered)</label>
            </div>
            <div className="actions">
              <button className="btn" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
