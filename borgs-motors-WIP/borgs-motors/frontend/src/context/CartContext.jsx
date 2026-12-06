import { createContext, useContext, useEffect, useReducer, useState } from "react";

const MAX_QTY = 99;
const KEY = "borgsCart";

const load = () => {
  try { const c = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(c) ? c : []; } catch { return []; }
};

function reducer(state, a) {
  switch (a.type) {
    case "add": {
      const qty = a.qty || 1;
      const ex = state.find((i) => i.id === a.product.id);
      if (ex) return state.map((i) => (i.id === ex.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i));
      const { id, name, price, brand, size, emoji, image } = a.product;
      return [...state, { id, name, price, brand, size, emoji, image, qty: Math.min(MAX_QTY, qty) }];
    }
    case "set": return state.map((i) => (i.id === a.id ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, a.qty)) } : i));
    case "remove": return state.filter((i) => i.id !== a.id);
    case "clear": return [];
    default: return state;
  }
}

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], load);
  const [toast, setToast] = useState("");

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} }, [items]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  const add = (product, qty = 1) => {
    if (!product.available) return;
    dispatch({ type: "add", product, qty });
    setToast(`${qty > 1 ? qty + " × " : ""}${product.name} added to cart`);
  };

  return (
    <CartCtx.Provider value={{ items, count, subtotal, add, MAX_QTY,
      setQty: (id, qty) => dispatch({ type: "set", id, qty }),
      remove: (id) => dispatch({ type: "remove", id }),
      clear: () => dispatch({ type: "clear" }), toast }}>
      {children}
    </CartCtx.Provider>
  );
}
