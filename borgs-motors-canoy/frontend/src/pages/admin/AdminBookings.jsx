import { Fragment, useCallback, useEffect, useState } from 'react'
import { errorMessage, getAdminBookings, getBookingOptions, updateAdminBooking } from '../../bookingApi'
import '../../booking.css'

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled']
const shortDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })

function BookingDetail({ booking, options, onSaved }) {
  const [status, setStatus] = useState(booking.status)
  const [date, setDate] = useState(booking.date)
  const [time, setTime] = useState(booking.time)
  const [note, setNote] = useState(booking.adminNote ?? '')
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const dirty = status !== booking.status || date !== booking.date || time !== booking.time || note !== (booking.adminNote ?? '')

  async function save() {
    setBusy(true)
    setMsg('')
    setErrors({})
    try {
      const updated = await updateAdminBooking(booking.id, { status, bookingDate: date, slotTime: time, adminNote: note })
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
        <p className="rp-muted" style={{ margin: 0 }}>
          {booking.customerName} · {booking.contactNumber} · {booking.motorcycle}
          {booking.notes && <><br />Customer note: {booking.notes}</>}
        </p>
        <label className="rp-field">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.status && <small className="rp-error">{errors.status}</small>}
        </label>
        <label className="rp-field">
          <span>Date (change it to reschedule)</span>
          <input type="date" value={date} min={options.minDate} onChange={(e) => setDate(e.target.value)} />
          {errors.bookingDate && <small className="rp-error">{errors.bookingDate}</small>}
        </label>
        <label className="rp-field">
          <span>Time</span>
          <select value={time} onChange={(e) => setTime(e.target.value)}>
            {options.slotTimes.map((t) => <option key={t.time} value={t.time}>{t.label}</option>)}
          </select>
          {errors.slotTime && <small className="rp-error">{errors.slotTime}</small>}
        </label>
        <label className="rp-field">
          <span>Note for the customer (shown when they track the booking)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          {errors.adminNote && <small className="rp-error">{errors.adminNote}</small>}
        </label>
        <div className="rp-detail-actions">
          <button type="button" className="rp-btn rp-btn-small" onClick={save} disabled={!dirty || busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
          {msg && <span className={msg.startsWith('Saved') ? 'rp-ok' : 'rp-error'}>{msg}</span>}
        </div>
      </div>
    </div>
  )
}

export default function AdminBookings() {
  const [options, setOptions] = useState(null)
  const [rows, setRows] = useState([])
  const [when, setWhen] = useState('upcoming')
  const [status, setStatus] = useState('')
  const [date, setDate] = useState('')
  const [branchId, setBranchId] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    getBookingOptions().then(setOptions).catch((e) => setError(errorMessage(e, 'Could not load branches.')))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setRows(await getAdminBookings({
        when, status: status || undefined, date: date || undefined,
        branchId: branchId || undefined, search: query || undefined,
      }))
    } catch (e) {
      setError(errorMessage(e, 'Could not load bookings.'))
    } finally {
      setLoading(false)
    }
  }, [when, status, date, branchId, query])

  useEffect(() => { load() }, [load])

  const replace = (updated) => setRows((list) => list.map((r) => (r.id === updated.id ? updated : r)))
  const quickConfirm = async (b) => {
    try { replace(await updateAdminBooking(b.id, { status: 'confirmed' })) } catch (e) { setError(errorMessage(e, 'Could not confirm.')) }
  }
  const pending = rows.filter((r) => r.status === 'pending').length

  return (
    <section>
      <h1 className="rp-title">Service bookings</h1>
      <p className="rp-muted">{rows.length} shown · {pending} waiting for confirmation</p>

      <form className="rp-filters" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()) }}>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reference, name, number or motorcycle" />
        <select value={when} onChange={(e) => setWhen(e.target.value)} aria-label="Upcoming or past">
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
          <option value="all">All dates</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={branchId} onChange={(e) => setBranchId(e.target.value)} aria-label="Filter by branch">
          <option value="">All branches</option>
          {options?.branches.map((b) => <option key={b.id} value={b.id}>{b.area}</option>)}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filter by date" />
        <button className="rp-btn rp-btn-small" type="submit">Search</button>
        <button className="rp-btn rp-btn-small rp-btn-ghost" type="button" onClick={load}>Refresh</button>
      </form>

      {error && <p className="rp-alert">{error}</p>}
      {loading && <p className="rp-muted">Loading…</p>}
      {!loading && !error && rows.length === 0 && <p className="rp-muted">No bookings found.</p>}

      {rows.length > 0 && options && (
        <div className="rp-scroll">
          <table className="rp-table">
            <thead>
              <tr><th>Reference</th><th>When</th><th>Branch</th><th>Service</th><th>Customer</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <Fragment key={b.id}>
                  <tr>
                    <td className="rp-mono">{b.reference}</td>
                    <td>{shortDate(b.date)}<br /><small>{b.timeLabel}</small></td>
                    <td>{options.branches.find((x) => x.id === b.branchId)?.area ?? b.branch}</td>
                    <td>{b.service}<br /><small>{b.motorcycle}</small></td>
                    <td>{b.customerName}<br /><small>{b.contactNumber}</small></td>
                    <td><span className={`bk-status bk-${b.status}`}>{b.status}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {b.status === 'pending' && (
                        <button type="button" className="rp-btn rp-btn-small" onClick={() => quickConfirm(b)}>Confirm</button>
                      )}{' '}
                      <button type="button" className="rp-btn rp-btn-small rp-btn-ghost" onClick={() => setOpenId(openId === b.id ? null : b.id)}>
                        {openId === b.id ? 'Close' : 'Details'}
                      </button>
                    </td>
                  </tr>
                  {openId === b.id && (
                    <tr className="rp-detail-row">
                      <td colSpan="7"><BookingDetail booking={b} options={options} onSaved={replace} /></td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
