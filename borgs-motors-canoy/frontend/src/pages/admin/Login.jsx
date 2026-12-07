import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { adminLogin, errorMessage } from '../../repolidonApi'

/** Admin login. Not linked anywhere on the public site: admins go to /admin/login directly. */
export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(ev) {
    ev.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await adminLogin(username.trim(), password)
      navigate(location.state?.from || '/admin/orders', { replace: true })
    } catch (e) {
      setError(errorMessage(e, 'Could not log in.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="rp-login">
      <form className="rp-card rp-login-card" onSubmit={submit}>
        <img className="rp-login-logo" src="/images/logo.jpg" alt="Borg's Motors" />
        <h1 className="rp-title">Admin login</h1>
        <label className="rp-field">
          <span>Username</span>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus />
        </label>
        <label className="rp-field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        {error && <p className="rp-alert" role="alert">{error}</p>}
        <button className="rp-btn" type="submit" disabled={busy || !username || !password}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </main>
  )
}
