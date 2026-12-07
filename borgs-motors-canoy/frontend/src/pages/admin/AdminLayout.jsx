import { NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom'
import { adminLogout } from '../../repolidonApi'

/** Admin header + tabs. Has its own look: it does not use the public site layout or navigation. */
export default function AdminLayout() {
  const { admin } = useOutletContext()
  const navigate = useNavigate()

  async function logout() {
    try { await adminLogout() } catch { /* leave anyway */ }
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="rp-admin">
      <header className="rp-admin-bar">
        <strong className="rp-admin-brand">BORG'S <span>ADMIN</span></strong>
        <nav className="rp-admin-nav" aria-label="Admin">
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'on' : '')}>Orders</NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => (isActive ? 'on' : '')}>Products</NavLink>
        </nav>
        <span className="rp-admin-user">{admin.username}</span>
        <button type="button" className="rp-btn rp-btn-small rp-btn-ghost" onClick={logout}>Log out</button>
      </header>
      <div className="rp-admin-body"><Outlet /></div>
    </div>
  )
}
