import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

function Header() {
  const { count } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
  };

  return (
    <header className="site-header">
      <div className="topbar">
        <span>📍 Matina Aplaya, Davao City</span>
        <span>📞 09561506729</span>
      </div>
      <div className="navbar">
        <Link className="brand" to="/" aria-label="Borgs Motorcycle home">
          {/* To use your logo: <img src="/logo.png" alt="Borgs Motorcycle" height="46" /> (put logo.png in frontend/public) */}
          <span className="brand-main">Borgs Motorcycle</span>
          <span className="brand-sub">Parts &amp; Accessories</span>
        </Link>
        <nav className="links" aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/branches">Branches</NavLink>
          {user && <NavLink to="/admin">Dashboard</NavLink>}
        </nav>
        <form className="search" onSubmit={search}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search parts, brands, sizes…" aria-label="Search products" />
        </form>
        {user ? (
          <button className="linkbtn" onClick={() => { logout(); navigate("/"); }}>Logout ({user.username})</button>
        ) : (
          <Link className="linkbtn" to="/login">Staff login</Link>
        )}
        <Link className="cart-btn" to="/cart" aria-label={`Cart, ${count} items`}>🛒<span className="badge">{count}</span></Link>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <strong>Borgs Motorcycle · Parts &amp; Accessories</strong>
      <span>Matina Aplaya, Davao City · 09561506729 · Facebook: Borgs Motor Parts</span>
      <em>GEAR UP. RIDE ON.</em>
    </footer>
  );
}

export default function Layout() {
  const { toast } = useCart();
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
