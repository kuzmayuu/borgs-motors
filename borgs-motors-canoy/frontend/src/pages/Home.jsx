import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { useFetch } from '../hooks'
import { api as shopApi } from '../goApi.js'
import ProductCard from '../components/ProductCard.jsx'
import Icon from '../components/Icons'
import { Reveal } from '../components/Reveal'
import ApiMessage from '../components/ApiMessage'

// Tile names match Go's catalog category aliases; "Services" now opens the Services page.
const CATEGORIES = [
  { name: 'Oils & Fluids', icon: 'oil' },
  { name: 'Parts', icon: 'gear' },
  { name: 'Tires', icon: 'tire' },
  { name: 'Riding Gear', icon: 'helmet' },
  { name: 'Accessories', icon: 'accessory' },
  { name: 'Services', icon: 'wrench', to: '/services' },
]

export default function Home() {
  const { business, error } = useBusiness()
  const { data: branchData } = useFetch('/branches')
  const { data: serviceData } = useFetch('/services')
  const [featured, setFeatured] = useState([])

  useEffect(() => {
    shopApi.featured().then((r) => setFeatured((r.data ?? []).slice(0, 4))).catch(() => {})
  }, [])

  if (!business) return <ApiMessage error={error} />
  const branches = branchData ?? []
  const jobs = (serviceData ?? []).filter((s) => !s.isMain).slice(0, 5)

  return (
    <main id="content" className="full">
      <section className="hero2">
        <div className="hero2-in">
          <div>
            <p className="eyebrow">Ride Stronger.</p>
            <h1>Borgs <span>Motorcycle</span></h1>
            <p className="lead">{business.intro}</p>
            <div className="btn-row">
              <Link className="btn big" to="/products">Browse Products <Icon name="arrow" size={18} /></Link>
              <Link className="btn dark big" to="/branches">Find a Branch</Link>
            </div>
          </div>
          <div className="hero-logo"><img src="/images/logo.jpg" alt="Borgs Motorcycle Parts & Accessories" /></div>
        </div>
      </section>

      <section className="trust" aria-label="Why choose us">
        <ul>
          <li><Icon name="shield" /> Trusted Quality</li>
          <li><Icon name="wrench" /> Expert Service</li>
          <li><Icon name="flag" /> Racing Performance</li>
        </ul>
      </section>

      <div className="sec">
        <nav className="cats2" aria-label="Shop by category">
          {CATEGORIES.map((c) => (
            <Link key={c.name} to={c.to ?? `/products?category=${encodeURIComponent(c.name)}`}>
              <Icon name={c.icon} size={34} />
              <span>{c.name}</span>
            </Link>
          ))}
        </nav>

        {featured.length > 0 && (
          <>
            <div className="sechead">
              <h2>Featured Products</h2>
              <Link className="more" to="/products">View All Products <Icon name="arrow" size={16} /></Link>
            </div>
            <div className="feat">
              {featured.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          </>
        )}
      </div>

      <section className="svc-band">
        <div className="svc-in">
          <div>
            <h2>Motorcycle <span>Repair &amp; Service</span></h2>
            <p>Keep your ride in top condition.</p>
            <div className="btn-row">
              <Link className="btn" to="/book">Book a Service <Icon name="arrow" size={18} /></Link>
              <Link className="btn dark" to="/services">Our Services</Link>
            </div>
          </div>
          {jobs.length > 0 && (
            <ul className="checks">
              {jobs.map((s) => <li key={s.id}><Icon name="check" size={18} /> {s.name}</li>)}
            </ul>
          )}
        </div>
      </section>

      <div className="sec">
        <div className="sechead"><h2>How it works</h2></div>
        <div className="row">
          <Reveal className="card"><b>1. Browse</b><p className="mut">Look through the catalog and check product details, prices and availability.</p></Reveal>
          <Reveal className="card"><b>2. Add to cart</b><p className="mut">Pick the items you need, change quantities and review your estimated total.</p></Reveal>
          <Reveal className="card"><b>3. Send an order request</b><p className="mut">Enter your name and contact number. A branch will contact you to confirm your order.</p></Reveal>
        </div>

        <div className="sechead"><h2>Our Branches</h2><Link className="more" to="/branches">All branches <Icon name="arrow" size={16} /></Link></div>
        <div className="row">
          {branches.map((b, i) => (
            <Reveal as={Link} key={b.id} className="card link-card" to={`/branches#branch-${i + 1}`}>
              <span className="tag">Branch {i + 1}</span>
              <p><b>{b.area}</b></p>
              <p className="mut">{b.address}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </main>
  )
}
