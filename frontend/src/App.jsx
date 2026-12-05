import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Placeholder from "./pages/Placeholder.jsx";
import Checkout from "./pages/Checkout.jsx";
import Orders from "./pages/Orders.jsx";

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Placeholder title="Home" owner="Canoy" text="Introduction, featured sections, and links to other pages." />} />
          <Route path="/about" element={<Placeholder title="About us" owner="Canoy" text="Business background, company information, and description." />} />
          <Route path="/branches" element={<Placeholder title="Branches" owner="Canoy" text="Three Davao City branches: addresses, contact numbers, hours, and map links." />} />
          <Route path="/catalog" element={<Placeholder title="Products" owner="Go" text="Product catalog. Use addToCart from src/data/cart.js." />} />
          <Route path="/product/:id" element={<Placeholder title="Product details" owner="Go" text="Complete product information and an Add to Cart button." />} />
          <Route path="/cart" element={<Placeholder title="Cart" owner="Go" text="Add, remove, change quantities, and show totals. Use getCart and saveCart from src/data/cart.js." />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
        </Routes>
      </main>
    </>
  );
}
