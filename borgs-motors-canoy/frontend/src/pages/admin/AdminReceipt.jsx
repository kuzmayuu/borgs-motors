import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorMessage, getReceipt } from '../../repolidonApi'

const peso = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const when = (s) => new Date(s).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

/** Printable receipt (about 80mm wide when printed). */
export default function AdminReceipt() {
  const { code } = useParams()
  const [r, setR] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getReceipt(code).then(setR).catch((e) => setError(errorMessage(e, 'Receipt not found.')))
  }, [code])

  if (error) return <p className="rp-alert">{error}</p>
  if (!r) return <p className="rp-muted">Loading receipt…</p>

  return (
    <section>
      <div className="rp-detail-actions rp-noprint" style={{ marginBottom: 16 }}>
        <button type="button" className="rp-btn rp-btn-small" onClick={() => window.print()}>Print receipt</button>
        <Link className="rp-btn rp-btn-small rp-btn-ghost" to="/admin/orders">Back to orders</Link>
      </div>

      <div className="rp-receipt">
        <div className="rp-rc-center">
          <strong>BORG'S MOTORS</strong><br />
          Motorcycle Parts &amp; Accessories<br />
          Matina Aplaya, Davao City<br />
          09561506729
        </div>
        <hr />
        <div>Transaction: <strong>{r.transaction_code}</strong></div>
        <div>Date: {when(r.paid_at)}</div>
        <div>Order: {r.reference_number}</div>
        <div>Customer: {r.customer_name}</div>
        <div>Contact: {r.contact_number}</div>
        <hr />
        {r.items.map((i) => (
          <div key={i.id} className="rp-rc-line">
            <div>{i.product_name}<br />{i.quantity} x {peso(i.unit_price)}</div>
            <div>{peso(i.line_total)}</div>
          </div>
        ))}
        <hr />
        <div className="rp-rc-line"><strong>TOTAL</strong><strong>{peso(r.total)}</strong></div>
        <div className="rp-rc-line"><span>Payment</span><span>{r.method === 'cash' ? 'Cash' : r.provider || 'E-wallet'}</span></div>
        {r.method === 'cash' ? (
          <>
            <div className="rp-rc-line"><span>Received</span><span>{peso(r.amount_tendered)}</span></div>
            <div className="rp-rc-line"><span>Change</span><span>{peso(r.change_due)}</span></div>
          </>
        ) : (
          <div className="rp-rc-line"><span>Reference no.</span><span>{r.reference_no}</span></div>
        )}
        <hr />
        <div className="rp-rc-center">GEAR UP. RIDE ON.</div>
      </div>
    </section>
  )
}
