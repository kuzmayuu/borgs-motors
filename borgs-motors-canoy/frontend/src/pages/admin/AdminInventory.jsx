import { useCallback, useEffect, useState } from 'react'
import {
  errorMessage, getStock, getStockAlerts, resolveStockAlert, setStockThreshold, updateAdminProduct,
} from '../../repolidonApi'

const when = (s) => new Date(s).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

function StockRow({ p, onChanged }) {
  const [stock, setStock] = useState(String(p.stock))
  const [threshold, setThreshold] = useState(String(p.threshold))
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const dirty = stock !== String(p.stock) || threshold !== String(p.threshold)

  async function save() {
    setBusy(true)
    setMsg('')
    setErrors({})
    try {
      if (stock !== String(p.stock)) await updateAdminProduct(p.id, { stock: stock.trim() })
      if (threshold !== String(p.threshold)) await setStockThreshold(p.id, threshold.trim())
      setMsg('Saved ✓')
      onChanged()
    } catch (e) {
      setErrors(e?.response?.data?.errors || {})
      setMsg(errorMessage(e, 'Could not save.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr>
      <td>
        <b>{p.name}</b>
        <small className="rp-muted"> {p.brand}{p.size ? ` · ${p.size}` : ''} · #{p.id}</small>
      </td>
      <td><span className={`rp-badge ${p.low ? 'rp-pending' : 'rp-completed'}`}>{p.stock <= 0 ? 'Out of stock' : p.low ? 'Low stock' : 'OK'}</span></td>
      <td>
        <input className="rp-input-num" type="number" min="0" step="1" value={stock} onChange={(e) => setStock(e.target.value)} aria-label={`Stock for ${p.name}`} />
        {errors.stock && <small className="rp-error">{errors.stock}</small>}
      </td>
      <td>
        <input className="rp-input-num" type="number" min="0" step="1" value={threshold} onChange={(e) => setThreshold(e.target.value)} aria-label={`Low-stock threshold for ${p.name}`} />
        {errors.low_stock_threshold && <small className="rp-error">{errors.low_stock_threshold}</small>}
      </td>
      <td>
        <button type="button" className="rp-btn rp-btn-small" onClick={save} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save'}</button>
        {msg && <small className={msg.startsWith('Saved') ? 'rp-ok' : 'rp-error'}> {msg}</small>}
      </td>
    </tr>
  )
}

export default function AdminInventory() {
  const [alerts, setAlerts] = useState([])
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 })
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('low')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [res, al] = await Promise.all([getStock({ search: query || undefined, filter, page }), getStockAlerts()])
      setItems(res.data)
      setMeta(res.meta)
      setAlerts(al)
    } catch (e) {
      setError(errorMessage(e, 'Could not load inventory.'))
    } finally {
      setLoading(false)
    }
  }, [query, filter, page])

  useEffect(() => { load() }, [load])

  async function resolve(id) {
    try {
      await resolveStockAlert(id)
      load()
    } catch (e) {
      setError(errorMessage(e, 'Could not resolve the alert.'))
    }
  }

  return (
    <section>
      <h1 className="rp-title">Inventory</h1>
      <p className="rp-muted">
        Stock goes down automatically when an order is paid. An alert opens when a product reaches its low-stock threshold
        (3 unless you set another number). Raising the stock above the threshold clears the alert.
      </p>

      {error && <p className="rp-alert">{error}</p>}

      <h2 className="rp-h2">Low-stock alerts</h2>
      {alerts.length === 0 ? (
        <p className="rp-muted">No open alerts.</p>
      ) : (
        <div className="rp-scroll">
          <table className="rp-table">
            <thead><tr><th>Product</th><th className="num">Now</th><th className="num">Threshold</th><th>Opened</th><th /></tr></thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.product_name}</b></td>
                  <td className="num">{a.current_stock}</td>
                  <td className="num">{a.threshold}</td>
                  <td>{when(a.created_at)}</td>
                  <td><button type="button" className="rp-btn rp-btn-small rp-btn-ghost" onClick={() => resolve(a.id)}>Resolve</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="rp-h2" style={{ marginTop: 28 }}>Stock levels</h2>
      <form className="rp-filters" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()) }}>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, brand or size" />
        <select value={filter} onChange={(e) => { setPage(1); setFilter(e.target.value) }} aria-label="Filter">
          <option value="low">Low or out of stock</option>
          <option value="all">All products</option>
        </select>
        <button className="rp-btn rp-btn-small" type="submit">Search</button>
      </form>

      {loading && <p className="rp-muted">Loading…</p>}
      {!loading && !error && items.length === 0 && <p className="rp-muted">No products found.</p>}
      {items.length > 0 && (
        <div className="rp-scroll">
          <table className="rp-table">
            <thead><tr><th>Product</th><th>Status</th><th>Stock</th><th>Low-stock threshold</th><th /></tr></thead>
            <tbody>{items.map((p) => <StockRow key={`${p.id}-${p.stock}-${p.threshold}`} p={p} onChanged={load} />)}</tbody>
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
