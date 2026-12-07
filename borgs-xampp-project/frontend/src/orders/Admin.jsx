import { useEffect, useState } from "react";
import { login, checkSession, logout, isLoggedIn, forgetToken } from "./ordersApi";
import AdminOrders from "./AdminOrders";
import "./orders.css";

export default function Admin({ onExit }) {
  const [state, setState] = useState(isLoggedIn() ? "checking" : "login");
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // A saved token is only trusted after the server confirms it.
  useEffect(() => {
    if (state !== "checking") return;
    checkSession()
      .then(() => setState("ok"))
      .catch((e) => {
        if (e.response?.status === 401) { forgetToken(); setState("login"); }
        else setState("offline");
      });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.username.trim(), form.password);
      setForm({ username: "", password: "" });
      setState("ok");
    } catch (err) {
      setError(err.response?.data?.error || "Could not reach the server. Is XAMPP Apache running?");
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => { await logout(); setState("login"); };
  const expired = () => { forgetToken(); setError("Session expired. Please log in again."); setState("login"); };

  if (state === "checking") return <main className="page"><p className="empty">Checking login…</p></main>;
  if (state === "offline")
    return <main className="page"><div className="error">Could not reach the server. Is XAMPP Apache running?</div></main>;
  if (state === "ok") return <AdminOrders onLogout={signOut} onUnauthorized={expired} onExit={onExit} />;

  return (
    <main className="page">
      <form className="card form-card login-card" onSubmit={submit} noValidate>
        <h1 className="page-title">Staff login</h1>
        <p className="note">Authorized Borg's Motors staff only.</p>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" autoComplete="username" value={form.username}
                 onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={form.password}
                 onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        {error && <div className="alert">{error}</div>}
        <button type="submit" className="btn big" disabled={loading}>{loading ? "Logging in…" : "Log in"}</button>
        <button type="button" className="link" onClick={onExit}>← Back to the site</button>
      </form>
    </main>
  );
}