import { Fragment, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage, getAdminOrders, getOrderReceipt, payOrder, updateAdminOrder } from '../../repolidonApi'

const STATUSES = ['pending', 'contacted', 'completed', 'cancelled']
const peso = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const when = (s) => new Date(s).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

/** Cash (amount given, change) or GCash (reference number). The server checks everything again. */
function PaymentDialog({ order, onClose, onPaid }) {
  const [method, setMethod] = useState('cash')
  const [tendered, setTendered] = useState('')
  const [ref, setRef] = useState('')
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const change = Number(tendered) - order.total

  async function submit(e) {
    e.preventDefault()
    const found = {}
    if (method === 'cash' && (tendered === '' || Number(tendered) < order.total)) {
      found.amount_tendered = 'Enter an amount equal to or more than the total.'
    }
    if (method === 'ewallet' && !ref.trim()) found.reference_no = 'Enter the GCash reference number.'
    setErrors(found)
    setMsg('')
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const receipt = await payOrder(order.id, method === 'cash'
        ? { method, amount_tendered: Number(tendered) }
        : { method, reference_no: ref.trim() })
      onPaid(receipt)
    } catch (err) {
      setErrors(err?.response?.data?.errors || {})
      setMsg(errorMessage(err, 'Payment failed. Nothing was saved.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rp-overlay" role="dialog" aria-modal="true" aria-label="Take payment">
      <form className="rp-card rp-dialog" onSubmit={submit} noValidate>
        <h2 className="rp-h2">Take payment</h2>
        <p className="rp-muted"><span className="rp-mono">{order.reference_number}</span> · {order.customer_name}</p>
        <div className="rp-total"><span>Total due</span><b>{peso(order.total)}</b></div>

        <div className="rp-seg" role="radiogroup" aria-label="Payment method">
          <label><input type="radio" name="method" checked={method === 'cash'} onChange={() => setMethod('cash')} /> Cash</label>
          <label><input type="radio" name="method" checked={method === 'ewallet'} onChange={() => setMethod('ewallet')} /> GCash</label>
        </div>

        {method === 'cash' ? (
          <label className="rp-field">
            <span>Amount received</span>
            <input type="number" min="0" step="0.01" value={tendered} onChange={(e) => setTendered(e.target.value)} />
            {tendered !== '' && Number(tendered) >= order.total && <small className="rp-ok">Change due: <b>{peso(change)}</b></small>}
            {errors.amount_tendered && <small className="rp-error">{errors.amount_tendered}</small>}
          </label>
        ) : (
          <label className="rp-field">
            <span>GCash reference number</span>
            <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} />
            {errors.reference_no && <small className="rp-error">{errors.reference_no}</small>}
          </label>
        )}

        {msg && <p className="rp-alert">{msg}</p>}
        <div className="rp-detail-actions">
          <button type="submit" className="rp-btn rp-btn-small" disabled={busy}>{busy ? 'Processing…' : 'Confirm payment'}</button>
          <button type="button" className="rp-btn rp-btn-small rp-btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

function OrderDetail({ order, onSaved, onPay, onReceipt }) {
  const [status, setStatus] = useState(order.status)
  const [name, setName] = useState(order.customer_name)
  const [phone, setPhone] = useState(order.contact_number)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const dirty = status !== order.status || name !== order.customer_name || phone !== order.contact_number
  const paid = order.status === 'completed'
  const canPay = order.status === 'pending' || order.status === 'contacted'

  async function save() {
    setBusy(true)
    setMsg('')
    setErrors({})
    try {
      const updated = await updateAdminOrder(order.id, { status, customer_name: name, contact_number: phone })
      onSaved(updated)
      setMsg('Saved ✓')
    } catch (e) {
      setErrors(e?.response?.data?.errors || {})
      setMsg(errorMessage(e, 'Could not save.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rp-detail">
      <div className="rp-detail-form">
        <label className="rp-field">
          <span>Customer name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
          {errors.customer_name && <small className="rp-error">{errors.customer_name}</small>}
        </label>
        <label className="rp-field">
          <span>Contact number</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
          {errors.contact_number && <small className="rp-error">{errors.contact_number}</small>}
        </label>
        <label className="rp-field">
          <span>Status</span>
          {/* "completed" is only reached by taking payment */}
          <select value={status} onChange={(e) => setStatus(e.target.value)} disabled={paid}>
            {STATUSES.filter((s) => s !== 'completed' || paid).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.status && <small className="rp-error">{errors.status}</small>}
        </label>
        <div className="rp-detail-actions">
          <button type="button" className="rp-btn rp-btn-small" onClick={save} disabled={!dirty || busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
          {canPay && <button type="button" className="rp-btn rp-btn-small rp-btn-dark" onClick={() => onPay(order)}>Take payment</button>}
          {paid && <button type="button" className="rp-btn rp-btn-small rp-btn-dark" onClick={() => onReceipt(order)}>View receipt</button>}
          {msg && <span className={msg.startsWith('Saved') ? 'rp-ok' : 'rp-error'}>{msg}</span>}
        </div>
      </div>

      <table className="rp-table rp-items">
        <thead>
          <tr><th>Product</th><th className="num">Price then</th><th className="num">Qty</th><th className="num">Line total</th></tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.id}>
              <td>{i.product_name}</td>
              <td className="num">{peso(i.unit_price)}</td>
              <td className="num">{i.quantity}</td>
              <td className="num">{peso(i.line_total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan="3">Total</td><td className="num"><b>{peso(order.total)}</b></td></tr>
        </tfoot>
      </table>
    </div>
  )
}

export default function AdminOrders() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)
  const [paying, setPaying] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setOrders(await getAdminOrders({ status: status || undefined, search: query || undefined }))
    } catch (e) {
      setError(errorMessage(e, 'Could not load orders.'))
    } finally {
      setLoading(false)
    }
  }, [status, query])

  useEffect(() => { load() }, [load])

  const replace = (updated) => setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)))

  async function showReceipt(order) {
    try {
      const r = await getOrderReceipt(order.id)
      navigate(`/admin/receipts/${r.transaction_code}`)
    } catch (e) {
      setError(errorMessage(e, 'Could not open the receipt.'))
    }
  }

  return (
    <section>
      <h1 className="rp-title">Order requests</h1>

      <form className="rp-filters" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()) }}>
        <input
          type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search reference, name or number"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="rp-btn rp-btn-small" type="submit">Search</button>
        <button className="rp-btn rp-btn-small rp-btn-ghost" type="button" onClick={load}>Refresh</button>
      </form>

      {error && <p className="rp-alert">{error}</p>}
      {loading && <p className="rp-muted">Loading…</p>}
      {!loading && !error && orders.length === 0 && <p className="rp-muted">No orders found.</p>}

      {orders.length > 0 && (
        <div className="rp-scroll">
          <table className="rp-table">
            <thead>
              <tr>
                <th>Reference</th><th>Date</th><th>Customer</th><th>Contact</th>
                <th className="num">Total</th><th>Status</th><th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <Fragment key={o.id}>
                  <tr className={openId === o.id ? 'open' : ''}>
                    <td><b className="rp-mono">{o.reference_number}</b></td>
                    <td>{when(o.created_at)}</td>
                    <td>{o.customer_name}</td>
                    <td><a href={`tel:${o.contact_number}`}>{o.contact_number}</a></td>
                    <td className="num">{peso(o.total)}</td>
                    <td><span className={`rp-badge rp-${o.status}`}>{o.status}</span></td>
                    <td>
                      <button type="button" className="rp-btn rp-btn-small rp-btn-ghost"
                              onClick={() => setOpenId(openId === o.id ? null : o.id)}>
                        {openId === o.id ? 'Close' : 'View / edit'}
                      </button>
                    </td>
                  </tr>
                  {openId === o.id && (
                    <tr className="rp-detail-row">
                      <td colSpan="7">
                        <OrderDetail order={o} onSaved={replace} onPay={setPaying} onReceipt={showReceipt} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paying && (
        <PaymentDialog
          order={paying}
          onClose={() => setPaying(null)}
          onPaid={(receipt) => navigate(`/admin/receipts/${receipt.transaction_code}`)}
        />
      )}
    </section>
  )
}
