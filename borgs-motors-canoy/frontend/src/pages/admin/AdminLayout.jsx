import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { adminLogout, getStockAlerts } from '../../repolidonApi'

/** Admin header + tabs. Has its own look: it does not use the public site layout or navigation. */
export default function AdminLayout() {
  const { admin } = useOutletContext()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [alerts, setAlerts] = useState([])

  // Low-stock alerts are checked on every page change, so the banner and the badge stay current.
  useEffect(() => {
    getStockAlerts().then(setAlerts).catch(() => setAlerts([]))
  }, [pathname])

  async function logout() {
    try { await adminLogout() } catch { /* leave anyway */ }
    navigate('/admin/login', { replace: true })
  }

  const names = alerts.slice(0, 3).map((a) => a.product_name).join(', ')

  return (
    <div className="rp-admin">
      <header className="rp-admin-bar rp-noprint">
        <strong className="rp-admin-brand">BORG'S <span>ADMIN</span></strong>
        <nav className="rp-admin-nav" aria-label="Admin">
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'on' : '')}>Orders</NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => (isActive ? 'on' : '')}>Products</NavLink>
          <NavLink to="/admin/bookings" className={({ isActive }) => (isActive ? 'on' : '')}>Bookings</NavLink>
          <NavLink to="/admin/inventory" className={({ isActive }) => (isActive ? 'on' : '')}>
            Inventory{alerts.length > 0 && <span className="rp-pill" aria-label={`${alerts.length} low-stock alerts`}>{alerts.length}</span>}
          </NavLink>
        </nav>
        <span className="rp-admin-user">{admin.username}</span>
        <button type="button" className="rp-btn rp-btn-small rp-btn-ghost" onClick={logout}>Log out</button>
      </header>
      {alerts.length > 0 && (
        <div className="rp-banner rp-noprint" role="alert">
          Low stock: {names}{alerts.length > 3 ? ` and ${alerts.length - 3} more` : ''}.{' '}
          <Link to="/admin/inventory">View inventory</Link>
        </div>
      )}
      <div className="rp-admin-body"><Outlet /></div>
    </div>
  )
}
