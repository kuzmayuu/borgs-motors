import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { telHref } from '../utils'

const navClass = ({ isActive }) => (isActive ? 'on' : '')

/** Shared header, footer, scroll progress bar and back-to-top button. Pages render inside <Outlet />. */
export default function Layout({ cartCount = 0 /* Go: pass the real cart count here */ }) {
  const { business } = useBusiness()
  const { pathname, hash } = useLocation()
  const prog = useRef(null)
  const [scrolled, setScrolled] = useState(false)
  const [showTop, setShowTop] = useState(false)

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

  return (
    <>
      <header className={scrolled ? 'sc' : ''}>
        <a className="skip" href="#content">Skip to content</a>
        <div id="prog" ref={prog} />
        <nav className="nav" aria-label="Main">
          <Link className="logo" to="/">
            <img className="lg" src="/images/logo.jpg" alt="Borg's Motors logo" />
            BORG'S<b>MOTORS</b>
          </Link>
          <NavLink to="/" end className={navClass}>Home</NavLink>
          <NavLink to="/products" className={navClass}>Products</NavLink>
          <NavLink to="/branches" className={navClass}>Branches</NavLink>
          <NavLink to="/about" className={navClass}>About</NavLink>
          <NavLink to="/cart" className={({ isActive }) => `cartb ${isActive ? 'on' : ''}`}>
            🛒 Cart ({cartCount})
          </NavLink>
        </nav>
      </header>

      <Outlet />

      <footer className="ft">
        <div className="fg">
          <div>
            <b>{(business?.fullName ?? "BORG'S MOTORS").toUpperCase()}</b>
            <p>Motorcycle parts and accessories in {business?.city ?? 'Davao City'}. Browse online, then let our branches confirm your order.</p>
          </div>
          <div>
            <b>Explore</b>
            <Link to="/">Home</Link>
            <Link to="/products">Products</Link>
            <Link to="/branches">Branches</Link>
            <Link to="/about">About</Link>
          </div>
          <div>
            <b>Contact</b>
            {business?.contacts.map((c) => (
              <a key={c.id} href={telHref(c.number)}>{c.number}</a>
            ))}
            {business?.email && <a href={`mailto:${business.email}`}>{business.email}</a>}
            {business?.facebookUrl && (
              <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer">Facebook page</a>
            )}
          </div>
        </div>
        <div className="fc">© 2026 Borg's Motors. Order requests are confirmed by our branches; the website does not process online payments.</div>
      </footer>

      <button id="top" type="button" aria-label="Back to top" className={showTop ? 'show' : ''}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
    </>
  )
}
