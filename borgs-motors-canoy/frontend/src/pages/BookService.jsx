import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createBooking, errorMessage, getBookingOptions, getSlots } from '../bookingApi'
import Icon from '../components/Icons'
import '../booking.css'

const EMPTY = {
  serviceId: '', branchId: '', bookingDate: '', slotTime: '',
  customerName: '', contactNumber: '', motorcycle: '', notes: '',
}

const longDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

function FieldError({ text }) {
  return text ? <span className="bk-error">{text}</span> : null
}

export default function BookService() {
  const [params] = useSearchParams()
  const [options, setOptions] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [slots, setSlots] = useState({ loading: false, list: [], message: '' })
  const [tick, setTick] = useState(0) // bump to reload the slots
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)

  // load services, branches and the allowed date range
  useEffect(() => {
    getBookingOptions()
      .then((o) => {
        setOptions(o)
        const wanted = params.get('service')
        if (wanted && o.services.some((s) => String(s.id) === wanted)) {
          setForm((f) => ({ ...f, serviceId: wanted }))
        }
      })
      .catch((e) => setLoadError(errorMessage(e, 'Could not load the booking form.')))
  }, [params])

  // load the time slots whenever the branch or date changes
  useEffect(() => {
    if (!form.branchId || !form.bookingDate) {
      setSlots({ loading: false, list: [], message: '' })
      return undefined
    }
    let alive = true
    setSlots({ loading: true, list: [], message: '' })
    getSlots(form.branchId, form.bookingDate)
      .then((d) => alive && setSlots({ loading: false, list: d.slots, message: d.message ?? '' }))
      .catch((e) => alive && setSlots({ loading: false, list: [], message: errorMessage(e) }))
    return () => { alive = false }
  }, [form.branchId, form.bookingDate, tick])

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((f) => ({ ...f, [key]: value, ...(key === 'branchId' || key === 'bookingDate' ? { slotTime: '' } : {}) }))
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    setFormError('')
    try {
      const result = await createBooking({ ...form, branchId: Number(form.branchId), serviceId: Number(form.serviceId) })
      setDone(result)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setErrors(err?.response?.data?.errors || {})
      setFormError(errorMessage(err, 'Could not send your booking.'))
      if (err?.response?.status === 409) { // someone took the slot first
        setForm((f) => ({ ...f, slotTime: '' }))
        setTick((t) => t + 1)
      }
    } finally {
      setBusy(false)
    }
  }

  if (loadError) return <main id="content"><p className="notice">{loadError} Make sure canoy_bookings.sql was imported.</p></main>
  if (!options) return <main id="content"><p className="mut">Loading…</p></main>

  if (done) {
    return (
      <main id="content">
        <div className="card bk-done">
          <span className="bk-check"><Icon name="check" size={32} /></span>
          <h2>Booking received!</h2>
          <p className="mut">Your reference number</p>
          <p className="bk-ref">{done.reference}</p>
          <ul className="info">
            <li><span>Service</span><strong>{done.service}</strong></li>
            <li><span>Branch</span><strong>{done.branch}</strong></li>
            <li><span>Date</span><strong>{longDate(done.date)}</strong></li>
            <li><span>Time</span><strong>{done.timeLabel}</strong></li>
            <li><span>Motorcycle</span><strong>{done.motorcycle}</strong></li>
          </ul>
          <p className="mut">
            Status: <span className="bk-status bk-pending">pending</span> A staff member will contact you at {done.contactNumber} to
            confirm. Keep your reference number: you need it, with your mobile number, to track or cancel this booking.
          </p>
          <div className="btn-row" style={{ justifyContent: 'center' }}>
            <Link className="btn" to={`/book/track?ref=${done.reference}`}>Track this booking</Link>
            <Link className="btn dark" to="/">Back to Home</Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main id="content">
      <div className="page-head">
        <p className="eyebrow">Keep your ride in top condition</p>
        <h1>Book a Service</h1>
        <p>Pick a service, a branch and a time. A staff member will confirm your booking by phone. Already booked?{' '}
          <Link to="/book/track" style={{ color: '#fff' }}>Track your booking</Link>.</p>
      </div>

      <form className="bk-form" onSubmit={submit} noValidate>
        {formError && <p className="bk-alert" role="alert">{formError}</p>}

        <section className="bk-section">
          <h3><span className="bk-num">1</span> Service and branch</h3>
          <div className="bk-grid">
            <label className="bk-field">
              Service
              <select value={form.serviceId} onChange={set('serviceId')} required>
                <option value="">Choose a service…</option>
                <optgroup label="Main services">
                  {options.services.filter((s) => s.isMain).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </optgroup>
                <optgroup label="Typical jobs">
                  {options.services.filter((s) => !s.isMain).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </optgroup>
              </select>
              <FieldError text={errors.serviceId} />
            </label>
            <label className="bk-field">
              Branch
              <select value={form.branchId} onChange={set('branchId')} required>
                <option value="">Choose a branch…</option>
                {options.branches.map((b) => <option key={b.id} value={b.id}>{b.area} - {b.address}</option>)}
              </select>
              <FieldError text={errors.branchId} />
            </label>
          </div>
        </section>

        <section className="bk-section">
          <h3><span className="bk-num">2</span> Date and time</h3>
          <label className="bk-field" style={{ maxWidth: 260 }}>
            Date
            <input type="date" value={form.bookingDate} min={options.minDate} max={options.maxDate} onChange={set('bookingDate')} required />
            <FieldError text={errors.bookingDate} />
          </label>

          <div style={{ marginTop: 14 }} aria-live="polite">
            {(!form.branchId || !form.bookingDate) && <p className="bk-help">Choose a branch and a date to see the available times.</p>}
            {slots.loading && <p className="bk-help">Checking available times…</p>}
            {slots.message && <p className="bk-alert">{slots.message}</p>}
            {slots.list.length > 0 && (
              <div className="bk-slots" role="group" aria-label="Available times">
                {slots.list.map((s) => (
                  <button key={s.time} type="button" className="bk-slot" disabled={!s.available}
                          aria-pressed={form.slotTime === s.time}
                          onClick={() => setForm((f) => ({ ...f, slotTime: s.time }))}>
                    {s.label}
                    <small>{s.available ? `${s.left} ${s.left === 1 ? 'place' : 'places'} left` : s.left === 0 ? 'Full' : 'Too soon'}</small>
                  </button>
                ))}
              </div>
            )}
            <FieldError text={errors.slotTime} />
          </div>
        </section>

        <section className="bk-section">
          <h3><span className="bk-num">3</span> About you and your motorcycle</h3>
          <div className="bk-grid">
            <label className="bk-field">
              Full name
              <input value={form.customerName} onChange={set('customerName')} maxLength={120} autoComplete="name" required />
              <FieldError text={errors.customerName} />
            </label>
            <label className="bk-field">
              Mobile number
              <input value={form.contactNumber} onChange={set('contactNumber')} maxLength={20} inputMode="tel" placeholder="09171234567" autoComplete="tel" required />
              <FieldError text={errors.contactNumber} />
            </label>
            <label className="bk-field">
              Motorcycle (brand and model)
              <input value={form.motorcycle} onChange={set('motorcycle')} maxLength={120} placeholder="Honda Click 125" required />
              <FieldError text={errors.motorcycle} />
            </label>
          </div>
          <label className="bk-field" style={{ marginTop: 14 }}>
            What does it need? (optional)
            <textarea value={form.notes} onChange={set('notes')} maxLength={500} placeholder="Example: strange noise when braking" />
            <small>{form.notes.length}/500</small>
            <FieldError text={errors.notes} />
          </label>
        </section>

        <div>
          <button className="btn big" type="submit" disabled={busy || !form.slotTime}>
            {busy ? 'Sending…' : 'Book this service'}
          </button>
          {!form.slotTime && <p className="bk-help" style={{ marginTop: 8 }}>Pick a time slot to continue.</p>}
        </div>
      </form>
    </main>
  )
}
