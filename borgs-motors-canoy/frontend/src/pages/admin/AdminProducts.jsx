import { useCallback, useEffect, useState } from 'react'
import { errorMessage, getAdminProducts, updateAdminProduct } from '../../repolidonApi'

function ProductRow({ p, onSaved }) {
  const [d, setD] = useState({ name: p.name, price: String(p.price), stock: String(p.stock), shown: p.shown })
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const dirty =
    d.name !== p.name || Number(d.price) !== p.price || d.stock !== String(p.stock) || d.shown !== p.shown

  async function save() {
    setBusy(true)
    setMsg('')
    setErrors({})
    try {
      const updated = await updateAdminProduct(p.id, {
        name: d.name,
        price: d.price === '' ? null : Number(d.price),
        stock: d.stock.trim(),
        shown: d.shown,
      })
      onSaved(updated)
      setD({ name: updated.name, price: String(updated.price), stock: String(updated.stock), shown: updated.shown })
      setMsg('Saved ✓')
    } catch (e) {
      setErrors(e?.response?.data?.errors || {})
      setMsg(errorMessage(e, 'Could not save.'))
    } finally {
      setBusy(false)
    }
  }

  const set = (k) => (e) => setD({ ...d, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  return (
    <tr className={d.shown ? '' : 'rp-hidden-row'}>
      <td className="rp-muted">{p.id}</td>
      <td>
        <input className="rp-input-wide" value={d.name} onChange={set('name')} aria-label="Product name" />
        <small className="rp-muted">{p.brand} · {p.category}{p.size ? ` · ${p.size}` : ''}</small>
        {errors.name && <small className="rp-error">{errors.name}</small>}
      </td>
      <td>
        <input className="rp-input-num" type="number" min="0" step="0.01" value={d.price} onChange={set('price')} aria-label="Price" />
        {errors.price && <small className="rp-error">{errors.price}</small>}
      </td>
      <td>
        <input className="rp-input-num" type="number" min="0" step="1" value={d.stock} onChange={set('stock')} aria-label="Stock" />
        {errors.stock && <small className="rp-error">{errors.stock}</small>}
      </td>
      <td className="rp-center-cell">
        <label className="rp-check"><input type="checkbox" checked={d.shown} onChange={set('shown')} /> Shown</label>
      </td>
      <td>
        <button type="button" className="rp-btn rp-btn-small" onClick={save} disabled={!dirty || busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        {msg && <small className={msg.startsWith('Saved') ? 'rp-ok' : 'rp-error'}> {msg}</small>}
      </td>
    </tr>
  )
}

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 })
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [visibility, setVisibility] = useState('shown')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getAdminProducts({ search: query || undefined, visibility, page })
      setProducts(res.data)
      setMeta(res.meta)
    } catch (e) {
      setError(errorMessage(e, 'Could not load products.'))
    } finally {
      setLoading(false)
    }
  }, [query, visibility, page])

  useEffect(() => { load() }, [load])

  const replace = (updated) => setProducts((list) => list.map((p) => (p.id === updated.id ? updated : p)))

  return (
    <section>
      <h1 className="rp-title">Products</h1>
      <p className="rp-muted">
        "Shown" products appear on the website. Stock of 0 shows as Out of Stock. Hidden products are kept but customers cannot see them.
      </p>

      <form className="rp-filters" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()) }}>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, brand or size" />
        <select value={visibility} onChange={(e) => { setPage(1); setVisibility(e.target.value) }} aria-label="Visibility">
          <option value="shown">Shown on website</option>
          <option value="hidden">Hidden</option>
          <option value="all">All products</option>
        </select>
        <button className="rp-btn rp-btn-small" type="submit">Search</button>
      </form>

      {error && <p className="rp-alert">{error}</p>}
      {loading && <p className="rp-muted">Loading…</p>}
      {!loading && !error && products.length === 0 && <p className="rp-muted">No products found.</p>}

      {products.length > 0 && (
        <div className="rp-scroll">
          <table className="rp-table">
            <thead>
              <tr><th>ID</th><th>Product</th><th>Price (₱)</th><th>Stock</th><th>Website</th><th /></tr>
            </thead>
            <tbody>
              {products.map((p) => <ProductRow key={p.id} p={p} onSaved={replace} />)}
            </tbody>
          </table>
        </div>
      )}

      <div className="rp-pager">
        <button className="rp-btn rp-btn-small rp-btn-ghost" disabled={meta.page <= 1 || loading} onClick={() => setPage(meta.page - 1)}>← Previous</button>
        <span>Page {meta.page} of {meta.pages} · {meta.total} products</span>
        <button className="rp-btn rp-btn-small rp-btn-ghost" disabled={meta.page >= meta.pages || loading} onClick={() => setPage(meta.page + 1)}>Next →</button>
      </div>
    </section>
  )
}
