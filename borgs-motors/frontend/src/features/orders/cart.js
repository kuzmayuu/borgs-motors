
const USE_MOCK = true; 

export const mockCart = [
  { productId: 1, name: "Motorcycle Brake Pads", price: 450, quantity: 2, imageUrl: "" },
  { productId: 2, name: "Engine Oil 1L", price: 380.5, quantity: 1, imageUrl: "" },
];

export function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("cart"));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {}
  return USE_MOCK ? mockCart : [];
}

export const clearCart = () => localStorage.removeItem("cart");

export const cartTotal = (cart) =>
  cart.reduce((s, i) => s + i.price * i.quantity, 0);

export const peso = (n) =>
  `₱${Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;