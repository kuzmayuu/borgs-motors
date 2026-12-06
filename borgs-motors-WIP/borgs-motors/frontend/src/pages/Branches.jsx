import { useEffect, useState } from "react";
import api, { errMsg } from "../api";

export default function Branches() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/branches").then(({ data }) => setList(data)).catch((e) => setErr(errMsg(e))).finally(() => setLoading(false));
  }, []);

  return (
    <main className="page">
      <h1 className="page-title">Our branches</h1>
      {err && <div className="error">{err}</div>}
      {loading && <p className="empty">Loading…</p>}
      <div className="grid branches">
        {list.map((b) => (
          <article className="card" key={b.id}>
            <h3>{b.name}</h3>
            <p>📍 {b.address}</p>
            {b.phone && <p>📞 <a className="link" href={`tel:${b.phone}`}>{b.phone}</a></p>}
            {b.hours && <p>🕒 {b.hours}</p>}
            <a className="btn ghost" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`}>Open in Maps</a>
          </article>
        ))}
      </div>
    </main>
  );
}
