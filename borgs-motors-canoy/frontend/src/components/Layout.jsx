import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { telHref } from '../utils'
import Icon from './Icons'

const navClass = ({ isActive }) => `lnk ${isActive ? 'on' : ''}`

/** Shared header, footer, scroll progress bar and back-to-top button. Pages render inside <Outlet />. */
export default function Layout({ cartCount = 0 }) {
  const { business } = useBusiness()
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  const prog = useRef(null)
  const [scrolled, setScrolled] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [q, setQ] = useState('')
  const phone = business?.contacts?.[0]

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      const h = document.documentElement.scrollHeight - window.innerHeight
      if (prog.current) prog.current.style.width = (h > 0 ? (y / h) * 100 : 0) + '%'
      setScrolled(y > 10)
      setShowTop(y > 500)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // new page -> start at the top (pages with a #hash scroll to it themselves)
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  const onSearch = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/products?search=${encodeURIComponent(term)}` : '/products')
    setQ('')
  }

  return (
    <>
      <header className={`site-header ${scrolled ? 'sc' : ''}`}>
        <a className="skip" href="#content">Skip to content</a>
        <div id="prog" ref={prog} />

        <div className="topbar">
          <div className="topbar-in">
            <span><Icon name="pin" size={14} /> {business?.city ?? 'Davao City'}</span>
            {phone && <a href={telHref(phone.number)}><Icon name="phone" size={14} /> {phone.number}</a>}
            <span className="sp" />
            {business?.facebookUrl && (
              <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook page">
                <Icon name="facebook" size={16} />
              </a>
            )}
            <Link to="/cart" className="topcart" aria-label={`Cart, ${cartCount} items`}>
              <Icon name="cart" size={18} /><span className="cartcount">{cartCount}</span>
            </Link>
          </div>
        </div>

        <nav className="nav" aria-label="Main">
          <Link className="logo" to="/"><img src="/images/logo.jpg" alt="Borgs Motorcycle Parts & Accessories" /></Link>
          <div className="links">
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink to="/products" className={navClass}>Products</NavLink>
            <NavLink to="/services" className={navClass}>Services</NavLink>
            <NavLink to="/about" className={navClass}>About</NavLink>
            <NavLink to="/branches" className={navClass}>Contact</NavLink>
          </div>
          <form className="search" role="search" onSubmit={onSearch}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products..." aria-label="Search products" />
            <button type="submit" aria-label="Search"><Icon name="search" size={18} /></button>
          </form>
          <Link className="btn shop" to="/products">Shop Now</Link>
        </nav>
      </header>

      <Outlet />

      <footer className="ft">
        <div className="fg">
          <div>
            <Link className="flogo" to="/"><img src="/images/logo.jpg" alt="Borgs Motorcycle Parts & Accessories" /></Link>
            <p>Motorcycle parts and accessories in {business?.city ?? 'Davao City'}. Gear up. Ride on.</p>
          </div>
          <div>
            <b>Quick Links</b>
            <Link to="/">Home</Link>
            <Link to="/products">Products</Link>
            <Link to="/services">Services</Link>
            <Link to="/book">Book a Service</Link>
            <Link to="/book/track">Track Booking</Link>
            <Link to="/about">About</Link>
            <Link to="/branches">Contact</Link>
          </div>
          <div>
            <b>Contact Us</b>
            {business?.contacts?.map((c) => (
              <a key={c.id} href={telHref(c.number)}><Icon name="phone" size={14} /> {c.number}</a>
            ))}
            {business?.email && <a href={`mailto:${business.email}`}><Icon name="mail" size={14} /> {business.email}</a>}
            {business?.facebookUrl && (
              <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer"><Icon name="facebook" size={14} /> {business.facebookName ?? 'Facebook'}</a>
            )}
          </div>
        </div>
        <div className="fc">
          <span>© 2026 Borgs Motorcycle. All Rights Reserved. Order requests are confirmed by our branches; no online payments.</span>
          <em>Ride Stronger. With <b>Borgs Motorcycle</b>.</em>
        </div>
      </footer>

      <button id="top" type="button" aria-label="Back to top" className={showTop ? 'show' : ''}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
    </>
  )
}
