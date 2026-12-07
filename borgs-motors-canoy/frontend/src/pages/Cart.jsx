import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../CartContext.jsx'
import { api, peso } from '../goApi.js'

import '../go.css'

export default function Cart() {
  const { items, dispatch, subtotal } = useCart()
  const [notes, setNotes] = useState([])

  // On load, re-check prices and stock with the server
  useEffect(() => {
    if (!items.length) return
    api.validateCart(items).then((r) => {
      setNotes(r.data.items.filter((l) => l.message).map((l) => `${l.name || 'An item'}: ${l.message}`))
      dispatch({ type: 'sync', lines: r.data.items })
    }).catch(() => {})
  }, [])

  if (!items.length) return <main className="wrap"><h1>Your cart is empty</h1><Link className="btn" to="/products">Browse Products</Link></main>
  return (
    <main className="wrap">
      <h1>Shopping Cart</h1>
      {notes.map((n) => <p key={n} className="error">{n}</p>)}
      <div className="cartgrid">
        <div>
          {items.map((i) => (
            <div className="line" key={i.id}>
              <img src={i.image_url || '/images/placeholder.svg'} alt="" />
              <div className="grow"><Link to={`/products/${i.id}`}><b>{i.name}</b></Link><br /><small className="muted">{i.brand} · {peso(i.price)} each</small></div>
              <div className="qty">
                <button aria-label="Decrease" onClick={() => dispatch({ type: 'setQty', id: i.id, qty: i.quantity - 1 })}>−</button>
                <span>{i.quantity}</span>
                <button aria-label="Increase" disabled={i.quantity >= i.stock} onClick={() => dispatch({ type: 'setQty', id: i.id, qty: i.quantity + 1 })}>+</button>
              </div>
              <div className="price">{peso(i.price * i.quantity)}</div>
              <button className="link" onClick={() => dispatch({ type: 'remove', id: i.id })}>Remove</button>
            </div>
          ))}
          <button className="link" onClick={() => dispatch({ type: 'clear' })}>Clear cart</button>
        </div>
        <aside className="summary">
          <h2>Order summary</h2>
          <p><span>Subtotal</span><b>{peso(subtotal)}</b></p>
          <p><span>Shipping / discount</span><b>{peso(0)}</b></p>
          <p className="total"><span>Estimated total</span><b>{peso(subtotal)}</b></p>
          <Link className="btn big" to="/checkout">Proceed to Checkout</Link>
        </aside>
      </div>
    </main>
  )
}
