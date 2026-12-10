import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../CartContext'
import { errorMessage, placeOrder } from '../repolidonApi'

const PHONE = /^09\d{9}$/ // exactly 11 digits, starting with 09
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u // letters, spaces and . ' ’ - only (no numbers)
const NAME_CHARS = /[^\p{L}\p{M}\s.'’-]/gu
const peso = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Checkout: name + contact number, order summary, then ONLY the reference number is shown. */
export default function Checkout() {
  const { items, dispatch, subtotal } = useCart() // items: { id, name, price, quantity } (id = productId)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reference, setReference] = useState('')
  const [copied, setCopied] = useState(false)

  function validate() {
    const e = {}
    const cleanName = name.trim().replace(/\s+/g, ' ')
    const cleanPhone = phone.replace(/[\s\-()]+/g, '')
    if (!cleanName) e.customerName = 'Please enter your name.'
    else if (cleanName.length < 2) e.customerName = 'Name is too short.'
    else if (!NAME.test(cleanName) || (cleanName.match(/\p{L}/gu) || []).length < 2) {
      e.customerName = 'Name can only have letters, spaces and . \' - (no numbers).'
    }
    if (!cleanPhone) e.contactNumber = 'Please enter your contact number.'
    else if (!PHONE.test(cleanPhone)) e.contactNumber = 'Enter an 11-digit mobile number starting with 09, like 09171234567.'
    if (items.length === 0) e.items = 'Your cart is empty. Add a product first.'
    return e
  }

  async function submit(ev) {
    ev.preventDefault()
    if (busy) return
    const e = validate()
    setErrors(e)
    setFormError('')
    if (Object.keys(e).length) return

    setBusy(true)
    try {
      const result = await placeOrder({
        customerName: name,
        contactNumber: phone,
        items: items.map((i) => ({ productId: i.id, quantity: i.quantity })), // no prices: the server uses its own
      })
      setReference(result.reference_number)
      // Order sent: empty the cart (localStorage "cart" + Go's CartContext)
      localStorage.removeItem('cart')
      localStorage.removeItem('cart_meta')
      dispatch({ type: 'clear' })
    } catch (err) {
      setErrors(err?.response?.data?.errors || {})
      setFormError(errorMessage(err, 'We could not send your order. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  function copy() {
    navigator.clipboard
      ?.writeText(reference)
      .then(() => setCopied(true))
      .catch(() => {})
  }

  if (reference) {
    return (
      <main className="rp-page" id="content">
        <section className="rp-card rp-success">
          <p className="rp-eyebrow">Order request received</p>
          <h1 className="rp-title">Thank you!</h1>
          <p>Your reference number is</p>
          <div className="rp-ref" aria-live="polite">{reference}</div>
          <button type="button" className="rp-btn rp-btn-dark" onClick={copy}>
            {copied ? 'Copied ✓' : 'Copy reference number'}
          </button>
          <p className="rp-muted">
            Please keep this number. One of our branches will contact you on the number you gave to confirm your
            order. No payment is taken on this website.
          </p>
          <Link className="rp-btn" to="/products">Continue shopping</Link>
        </section>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <main className="rp-page" id="content">
        <section className="rp-card rp-success">
          <h1 className="rp-title">Your cart is empty</h1>
          <p className="rp-muted">Add a product to your cart before checking out.</p>
          <Link className="rp-btn" to="/products">Browse products</Link>
        </section>
      </main>
    )
  }

  return (
    <main className="rp-page" id="content">
      <h1 className="rp-title">Checkout</h1>
      <form className="rp-checkout" onSubmit={submit} noValidate>
        <section className="rp-card">
          <h2 className="rp-h2">Your details</h2>

          <label className="rp-field">
            <span>Full name</span>
            <input
              type="text" value={name} onChange={(e) => setName(e.target.value.replace(NAME_CHARS, ''))} // numbers cannot be typed
              autoComplete="name" maxLength={120} aria-invalid={!!errors.customerName}
            />
            {errors.customerName && <small className="rp-error">{errors.customerName}</small>}
          </label>

          <label className="rp-field">
            <span>Contact number</span>
            <input
              type="tel" inputMode="numeric" value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))} // digits only, 11 at most
              autoComplete="tel" placeholder="09171234567" maxLength={11} aria-invalid={!!errors.contactNumber}
            />
            {errors.contactNumber && <small className="rp-error">{errors.contactNumber}</small>}
          </label>

          {errors.items && <p className="rp-alert">{errors.items} <Link to="/cart">Review cart</Link></p>}
          {formError && !errors.items && <p className="rp-alert" role="alert">{formError}</p>}

          <button className="rp-btn" type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Send order request'}
          </button>
          <p className="rp-muted">Our branch will contact you to confirm availability and arrange payment and pickup.</p>
        </section>

        <aside className="rp-card">
          <h2 className="rp-h2">Order summary</h2>
          <ul className="rp-lines">
            {items.map((i) => (
              <li key={i.id}>
                <span>{i.name} <em>× {i.quantity}</em></span>
                <b>{peso(i.price * i.quantity)}</b>
              </li>
            ))}
          </ul>
          <div className="rp-total"><span>Estimated total</span><b>{peso(subtotal)}</b></div>
          <p className="rp-muted">Final prices are checked again when you send the order.</p>
          <Link to="/cart">← Back to cart</Link>
        </aside>
      </form>
    </main>
  )
}
