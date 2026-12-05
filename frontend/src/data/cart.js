// Cart structure (Go defines the real one): { id, name, brand, price, qty }
const KEY = "borgs_cart";

export const SAMPLE_CART = [
  { id: "P-001", name: "Full Face Helmet", brand: "Universal", price: 3500, qty: 1 },
  { id: "P-002", name: "Drive Chain Set", brand: "Honda", price: 1800, qty: 2 },
  { id: "P-003", name: "Brake Disc", brand: "Yamaha", price: 2200, qty: 1 }
];

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart));
  } catch {
    /* storage blocked: ignore */
  }
}

export function addToCart(product, qty = 1) {
  const cart = getCart();
  const hit = cart.find((i) => i.id === product.id);
  if (hit) hit.qty += qty;
  else cart.push({ id: product.id, name: product.name, brand: product.brand, price: product.price, qty });
  saveCart(cart);
}

export const cartTotal = (cart) => cart.reduce((sum, i) => sum + i.price * i.qty, 0);
