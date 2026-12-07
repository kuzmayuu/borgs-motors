import { createContext, useContext, useEffect, useReducer } from 'react'
import { useLocation } from 'react-router-dom'

// Shared contract with the Checkout page: localStorage key "cart" holds
//   [{ productId, name, price, quantity }]   (exactly these four fields)
// Display-only extras (brand, stock, image) live under "cart_meta" so "cart" stays clean.
// In memory each item is { id, name, brand, price, stock, image_url, quantity } (id = productId).
const CartContext = createContext(null)
const KEY = 'cart', META = 'cart_meta'

function load() {
  try {
    const cart = JSON.parse(localStorage.getItem(KEY)) || []
    const meta = JSON.parse(localStorage.getItem(META)) || {}
    return cart.map((c) => ({
      id: c.productId, name: c.name, price: Number(c.price), quantity: Number(c.quantity),
      brand: meta[c.productId]?.brand || '', image_url: meta[c.productId]?.image_url || null,
      stock: meta[c.productId]?.stock ?? 999, // real stock arrives from /cart/validate
    }))
  } catch { return [] }
}

function reducer(state, a) {
  switch (a.type) {
    case 'add': {
      const found = state.find((i) => i.id === a.item.id)
      const qty = Math.min((found?.quantity || 0) + (a.qty || 1), a.item.stock)
      if (found) return state.map((i) => (i.id === a.item.id ? { ...i, quantity: qty } : i))
      const { id, name, brand, price, stock, image_url } = a.item
      return [...state, { id, name, brand, price, stock, image_url, quantity: qty }]
    }
    case 'setQty': return state.map((i) => (i.id === a.id ? { ...i, quantity: Math.max(1, Math.min(a.qty, i.stock)) } : i))
    case 'remove': return state.filter((i) => i.id !== a.id)
    case 'clear': return []
    case 'load': return a.items
    case 'sync': // fresh price/stock from the API
      return state.flatMap((i) => {
        const v = a.lines.find((l) => l.product_id === i.id)
        if (!v || !v.valid) return []
        return [{ ...i, price: v.price, stock: v.stock, quantity: v.quantity }]
      })
    default: return state
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], load)
  const { pathname } = useLocation()

  // Save in the shared format
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items.map((i) => ({ productId: i.id, name: i.name, price: i.price, quantity: i.quantity }))))
    localStorage.setItem(META, JSON.stringify(Object.fromEntries(items.map((i) => [i.id, { brand: i.brand, stock: i.stock, image_url: i.image_url }]))))
  }, [items])

  // Checkout may empty the cart: re-read it whenever the page changes
  useEffect(() => {
    const fresh = load()
    const same = JSON.stringify(fresh.map((i) => [i.id, i.quantity])) === JSON.stringify(items.map((i) => [i.id, i.quantity]))
    if (!same) dispatch({ type: 'load', items: fresh })
  }, [pathname])

  const count = items.reduce((s, i) => s + i.quantity, 0)
  const subtotal = items.reduce((s, i) => s + i.quantity * i.price, 0)
  return <CartContext.Provider value={{ items, dispatch, count, subtotal }}>{children}</CartContext.Provider>
}
export const useCart = () => useContext(CartContext)
