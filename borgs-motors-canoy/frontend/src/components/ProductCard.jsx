import { Link } from 'react-router-dom'
import { useCart } from '../CartContext.jsx'
import { peso } from '../goApi.js'

export default function ProductCard({ p }) {
  const { dispatch } = useCart()
  return (
    <article className="card">
      <Link to={`/products/${p.id}`} className="thumb">
        <img src={p.image_url || '/images/placeholder.svg'} alt={p.name} loading="lazy" />
      </Link>
      <div className="cardbody">
        <small className="muted">{p.brand} · {p.category}</small>
        <h3><Link to={`/products/${p.id}`}>{p.name}</Link></h3>
        {p.size && <small>Size: {p.size}</small>}
        {p.measurements && <small>Measurements: {p.measurements}</small>}
        <span className={'pill ' + (p.stock > 0 ? 'ok' : 'out')}>{p.availability}</span>
        <div className="price">{peso(p.price)}</div>
        <button className="btn" disabled={p.stock <= 0} onClick={() => dispatch({ type: 'add', item: p })}>
          {p.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </article>
  )
}
