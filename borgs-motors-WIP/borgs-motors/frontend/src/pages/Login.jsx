import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ username: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!f.username.trim() || !f.password) { setErr("Enter your username and password."); return; }
    setBusy(true); setErr("");
    try {
      await login(f.username.trim(), f.password);
      navigate((loc.state && loc.state.from) || "/admin", { replace: true });
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page narrow">
      <h1 className="page-title">Staff login</h1>
      <form className="formbox" onSubmit={submit}>
        {err && <div className="error" role="alert">{err}</div>}
        <label className="field">Username
          <input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" autoFocus />
        </label>
        <label className="field">Password
          <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" />
        </label>
        <button className="btn big" disabled={busy}>{busy ? "Signing in…" : "Log in"}</button>
      </form>
    </main>
  );
}
