import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { user } = useAuth();
  return (
    <main className="page">
      <h1 className="page-title">Dashboard <small>({user.fullName} · {user.role})</small></h1>
      <div className="tabs">
        <NavLink to="/admin" end>Orders</NavLink>
        {user.role === "admin" && <NavLink to="/admin/products">Products</NavLink>}
      </div>
      <Outlet />
    </main>
  );
}
