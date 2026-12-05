import { Link } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { useFetch } from '../hooks'
import { telHref } from '../utils'
import { CountUp, Reveal } from '../components/Reveal'
import ApiMessage from '../components/ApiMessage'

// Category tiles link to the catalog (Go can read ?category=...)
const CATEGORIES = [
  { name: 'Oils & Fluids', icon: '🛢️' },
  { name: 'Parts', icon: '⚙️' },
  { name: 'Tires', icon: '🛞' },
  { name: 'Riding Gear', icon: '🪖' },
  { name: 'Accessories', icon: '📱' },
  { name: 'Services', icon: '🔧' },
]

export default function Home() {
  const { business, error } = useBusiness()
  const { data: branchData } = useFetch('/api/branches')
  const branches = branchData ?? []

  if (!business) return <ApiMessage error={error} />
  const phone = business.contacts[0]

  return (
    <main id="content">
      <section className="hero">
        <div className="ht">
          <span className="pill">🏍️ PARTS · ACCESSORIES · SERVICE</span>
          <h1>{business.tagline}</h1>
          <p>{business.intro}</p>
          <Link className="btn" to="/products">Browse products</Link>{' '}
          <Link className="btn alt light" to="/branches">Find a branch</Link>
          <ul className="hero-meta">
            <li>📍 {branches.length} branches in {business.city}</li>
            {phone && <li>📞 <a href={telHref(phone.number)}>{phone.number}</a></li>}
            {business.email && <li>✉️ <a href={`mailto:${business.email}`}>{business.email}</a></li>}
          </ul>
        </div>
        <svg className="bike" viewBox="0 0 240 140" aria-hidden="true">
          <g className="wh"><circle cx="50" cy="100" r="30" fill="none" stroke="#eee" strokeWidth="6" /><path d="M50 72v56M22 100h56M30 80l40 40M70 80l-40 40" stroke="#888" strokeWidth="2" /></g>
          <g className="wh"><circle cx="190" cy="100" r="30" fill="none" stroke="#eee" strokeWidth="6" /><path d="M190 72v56M162 100h56M170 80l40 40M210 80l-40 40" stroke="#888" strokeWidth="2" /></g>
          <path d="M50 100L98 64h52l40 36M98 64l30 36h40" fill="none" stroke="#e00a0a" strokeWidth="6" strokeLinejoin="round" />
          <rect x="100" y="66" width="42" height="26" rx="6" fill="#555" />
          <path d="M96 52q26-24 56-4l-6 14h-44z" fill="#e00a0a" />
          <rect x="150" y="50" width="36" height="9" rx="4" fill="#222" />
          <path d="M190 100L174 46l16-10" fill="none" stroke="#ddd" strokeWidth="5" strokeLinecap="round" />
          <circle cx="198" cy="52" r="7" fill="#ffd43b" />
          <path d="M96 92L62 98" stroke="#aaa" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </section>

      <Reveal as="section" className="stats">
        <div><CountUp to={branches.length} /><span>Branches in {business.city}</span></div>
        <div><CountUp to={business.contacts.length} /><span>Contact numbers</span></div>
        <div><CountUp to={CATEGORIES.length} /><span>Product categories</span></div>
      </Reveal>

      <Reveal as="h2">Shop by category</Reveal>
      <div className="cats">
        {CATEGORIES.map((c) => (
          <Reveal as={Link} key={c.name} to={`/products?category=${encodeURIComponent(c.name)}`}>
            <span>{c.icon}</span>
            <b>{c.name}</b>
            <small>View products</small>
          </Reveal>
        ))}
      </div>

      <Reveal as="h2">How it works</Reveal>
      <div className="row">
        <Reveal className="card"><b>1. Browse</b><p className="mut">Look through the catalog and check product details, prices and availability.</p></Reveal>
        <Reveal className="card"><b>2. Add to cart</b><p className="mut">Pick the items you need, change quantities and review your estimated total.</p></Reveal>
        <Reveal className="card"><b>3. Send an order request</b><p className="mut">Enter your name and contact number. A branch will contact you to confirm your order.</p></Reveal>
      </div>

      <Reveal as="h2">Why ride with Borg's</Reveal>
      <div className="row">
        <Reveal className="card"><div className="ic">🔩</div><b>Quality parts &amp; accessories</b><p className="mut">Reliable products for maintaining, repairing or upgrading your motorcycle.</p></Reveal>
        <Reveal className="card"><div className="ic">📍</div><b>Three branches in Davao City</b><p className="mut">Quimpo, Matina Aplaya and Cabantian, so there is one close to you.</p></Reveal>
        <Reveal className="card"><div className="ic">💬</div><b>Personal confirmation</b><p className="mut">Our staff confirms availability, payment and pickup with you directly.</p></Reveal>
      </div>

      <Reveal as="h2">Our branches</Reveal>
      <div className="row">
        {branches.map((b, i) => (
          <Reveal as={Link} key={b.id} className="card link-card" to={`/branches#branch-${i + 1}`}>
            <span className="tag">Branch {i + 1}</span>
            <p><b>{b.area}</b></p>
            <p className="mut">{b.address}</p>
          </Reveal>
        ))}
      </div>

      <Reveal as="section" className="cta">
        <div>
          <h2>Ready to gear up?</h2>
          <p>Browse the catalog and send your order request today.</p>
        </div>
        <Link className="btn" to="/products">Start shopping</Link>
      </Reveal>
    </main>
  )
}
