import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api, peso } from '../goApi.js'
import { useCart } from '../CartContext.jsx'
import ProductCard from '../components/ProductCard.jsx'

import '../go.css'

export default function Product() {
  const { id } = useParams()
  const { dispatch } = useCart()
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  useEffect(() => { setD(null); setErr(''); setQty(1); setAdded(false); api.product(id).then((r) => setD(r.data)).catch((e) => setErr(e.message)) }, [id])

  if (err) return <main className="wrap"><p className="error">{err}</p><Link className="btn" to="/products">Back to products</Link></main>
  if (!d) return <main className="wrap"><p className="muted">Loading…</p></main>
  const p = d.product
  const rows = [['Brand', p.brand], ['Category', p.category], ['Size', p.size], ['Measurements', p.measurements], ['SKU', p.sku]].filter((r) => r[1])
  return (
    <main className="wrap">
      <p><Link to="/products">← All products</Link></p>
      <div className="detail">
        <img src={p.image_url || '/images/placeholder.svg'} alt={p.name} />
        <div>
          <h1>{p.name}</h1>
          <div className="price big">{peso(p.price)}</div>
          <span className={'pill ' + (p.stock > 0 ? 'ok' : 'out')}>{p.availability}{p.stock > 0 && ` (${p.stock} in stock)`}</span>
          <p>{p.description}</p>
          <table className="specs"><tbody>{rows.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>
          <div className="qty">
            <button aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
            <span>{qty}</span>
            <button aria-label="Increase quantity" onClick={() => setQty(Math.min(p.stock, qty + 1))}>+</button>
          </div>
          <button className="btn big" disabled={p.stock <= 0} onClick={() => { dispatch({ type: 'add', item: p, qty }); setAdded(true) }}>
            {p.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
          </button>
          {added && <p className="ok-text">Added to cart. <Link to="/cart">View cart</Link></p>}
        </div>
      </div>
      {d.related.length > 0 && <><h2>More in {p.category}</h2><div className="grid">{d.related.map((r) => <ProductCard key={r.id} p={r} />)}</div></>}
    </main>
  )
}
