import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { adminMe, errorMessage } from '../repolidonApi'

/** Wraps the admin pages. The real protection is in PHP (401 without a login); this only decides what to show. */
export default function ProtectedRoute() {
  const location = useLocation()
  const [state, setState] = useState({ status: 'loading', admin: null, message: '' })

  useEffect(() => {
    let alive = true
    adminMe()
      .then((admin) => alive && setState({ status: 'ok', admin, message: '' }))
      .catch((e) => {
        if (!alive) return
        if (e?.response?.status === 401) setState({ status: 'denied', admin: null, message: '' })
        else setState({ status: 'error', admin: null, message: errorMessage(e) })
      })
    return () => { alive = false }
  }, [])

  if (state.status === 'loading') return <p className="rp-center">Checking your login…</p>
  if (state.status === 'denied') return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  if (state.status === 'error') return <p className="rp-center rp-alert">{state.message}</p>
  return <Outlet context={{ admin: state.admin }} />
}
