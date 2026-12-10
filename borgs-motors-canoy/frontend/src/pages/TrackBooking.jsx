import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { cancelBooking, errorMessage, lookupBooking } from '../bookingApi'
import '../booking.css'

const MESSAGES = {
  pending: 'We received your booking. A staff member will contact you to confirm it.',
  confirmed: 'Your booking is confirmed. Please arrive on time at the branch.',
  completed: 'This booking is completed. Thank you for choosing Borgs Motorcycle!',
  cancelled: 'This booking was cancelled.',
}

const longDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

export default function TrackBooking() {
  const [params] = useSearchParams()
  const [reference, setReference] = useState(params.get('ref') ?? '')
  const [phone, setPhone] = useState('')
  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)

  async function find(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setBooking(null)
    setAsking(false)
    try {
      setBooking(await lookupBooking(reference, phone))
    } catch (err) {
      setError(errorMessage(err, 'Could not find that booking.'))
    } finally {
      setBusy(false)
    }
  }

  async function cancel() {
    setBusy(true)
    setError('')
    try {
      setBooking(await cancelBooking(booking.reference, booking.contactNumber))
      setAsking(false)
    } catch (err) {
      setError(errorMessage(err, 'Could not cancel the booking.'))
    } finally {
      setBusy(false)
    }
  }

  const canCancel = booking && (booking.status === 'pending' || booking.status === 'confirmed')

  return (
    <main id="content">
      <div className="page-head">
        <p className="eyebrow">Check your appointment</p>
        <h1>Track a Booking</h1>
        <p>Enter the reference number you received and the mobile number you booked with.</p>
      </div>

      <div className="bk-track">
        <form className="bk-section" onSubmit={find}>
          <div className="bk-grid">
            <label className="bk-field">
              Reference number
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="SV-K7P4TX" maxLength={20} required />
            </label>
            <label className="bk-field">
              Mobile number
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09171234567" inputMode="tel" maxLength={20} required />
            </label>
          </div>
          <div className="btn-row">
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Searching…' : 'Find my booking'}</button>
            <Link className="btn dark" to="/book">New booking</Link>
          </div>
        </form>

        {error && <p className="bk-alert" role="alert" style={{ marginTop: 14 }}>{error}</p>}

        {booking && (
          <div className="card" style={{ marginTop: 16 }}>
            <p style={{ margin: 0 }}>
              <span className={`bk-status bk-${booking.status}`}>{booking.status}</span>{' '}
              <b>{booking.reference}</b>
            </p>
            <p className="mut">{MESSAGES[booking.status]}</p>
            <ul className="info">
              <li><span>Service</span><strong>{booking.service}</strong></li>
              <li><span>Branch</span><strong>{booking.branch}</strong></li>
              <li><span>Date</span><strong>{longDate(booking.date)}</strong></li>
              <li><span>Time</span><strong>{booking.timeLabel}</strong></li>
              <li><span>Motorcycle</span><strong>{booking.motorcycle}</strong></li>
              {booking.adminNote && <li><span>Note from the shop</span><strong>{booking.adminNote}</strong></li>}
            </ul>
            {canCancel && !asking && (
              <button type="button" className="btn dark" onClick={() => setAsking(true)}>Cancel this booking</button>
            )}
            {canCancel && asking && (
              <div className="btn-row">
                <span style={{ alignSelf: 'center', fontWeight: 600 }}>Cancel this booking?</span>
                <button type="button" className="btn" onClick={cancel} disabled={busy}>Yes, cancel it</button>
                <button type="button" className="btn dark" onClick={() => setAsking(false)}>Keep it</button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
