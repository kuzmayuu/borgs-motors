import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../goApi.js'
import ProductCard from '../components/ProductCard.jsx'

import '../go.css'

export default function Catalog() {
  const [sp, setSp] = useSearchParams()
  const [cats, setCats] = useState([])
  const [brands, setBrands] = useState([])
  const [res, setRes] = useState({ data: [], meta: null })
  const [state, setState] = useState('loading')
  const [search, setSearch] = useState(sp.get('search') || '')
  const get = (k) => sp.get(k) || ''

  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete('page'); setSp(n) }
  useEffect(() => { api.categories().then((r) => setCats(r.data)); api.brands().then((r) => setBrands(r.data)) }, [])
  useEffect(() => { const t = setTimeout(() => search !== get('search') && set('search', search), 400); return () => clearTimeout(t) }, [search])
  useEffect(() => {
    setState('loading')
    api.products(Object.fromEntries(sp)).then((r) => { setRes(r); setState('done') }).catch(() => setState('error'))
  }, [sp])

  const pages = res.meta?.pages || 1, page = Number(get('page')) || 1
  const go = (n) => { const x = new URLSearchParams(sp); x.set('page', n); setSp(x); window.scrollTo(0, 0) }

  return (
    <main className="wrap catalog">
      <aside className="filters">
        <label>Search<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" /></label>
        <label>Part category
          <select value={get('category')} onChange={(e) => set('category', e.target.value)}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c.id} value={c.slug}>{c.name} ({c.product_count})</option>)}
          </select></label>
        <label>Brand
          <select value={get('brand')} onChange={(e) => set('brand', e.target.value)}>
            <option value="">All brands</option>
            {brands.map((b) => <option key={b.id} value={b.slug}>{b.name} ({b.product_count})</option>)}
          </select></label>
        <label>Availability
          <select value={get('availability')} onChange={(e) => set('availability', e.target.value)}>
            <option value="">All</option><option value="available">Available</option><option value="out">Out of Stock</option>
          </select></label>
        <div className="row">
          <label>Min ₱<input type="number" min="0" value={get('min_price')} onChange={(e) => set('min_price', e.target.value)} /></label>
          <label>Max ₱<input type="number" min="0" value={get('max_price')} onChange={(e) => set('max_price', e.target.value)} /></label>
        </div>
        <label>Sort by
          <select value={get('sort')} onChange={(e) => set('sort', e.target.value)}>
            <option value="">Name A-Z</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
          </select></label>
        <button className="btn dark" onClick={() => { setSearch(''); setSp({}) }}>Clear filters</button>
      </aside>
      <section>
        <h1>Products {res.meta && <small className="muted">({res.meta.total})</small>}</h1>
        {state === 'error' && <p className="error">Could not load products. Check that the Spring Boot backend is running and MySQL is started in XAMPP.</p>}
        {state === 'loading' && <div className="grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="card skeleton" />)}</div>}
        {state === 'done' && res.data.length === 0 && <p className="muted">No products match your filters. Try clearing them.</p>}
        {state === 'done' && <div className="grid">{res.data.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
        {pages > 1 && (
          <div className="pager">
            <button className="btn dark" disabled={page <= 1} onClick={() => go(page - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button className="btn dark" disabled={page >= pages} onClick={() => go(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </main>
  )
}
