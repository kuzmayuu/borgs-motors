import { Link } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { telHref } from '../utils'
import { Reveal } from '../components/Reveal'
import Icon from '../components/Icons'
import ApiMessage from '../components/ApiMessage'

export default function About() {
  const { business, error } = useBusiness()
  if (!business) return <ApiMessage error={error} />

  return (
    <main id="content">
      <div className="page-head">
        <p className="eyebrow">Who we are</p>
        <h1>About Us</h1>
        <p>{business.fullName}</p>
      </div>

      <Reveal className="card about">
        <div className="about-logo"><img src="/images/logo.jpg" alt={business.fullName} /></div>
        <div>
          {business.about.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </Reveal>

      <div className="two">
        <Reveal className="card">
          <h3>Business information</h3>
          <ul className="info">
            <li><span>Business</span><strong>{business.fullName}</strong></li>
            <li><span>Based in</span><strong>{business.city}</strong></li>
            <li><span>Email</span><strong><a href={`mailto:${business.email}`}>{business.email}</a></strong></li>
            <li>
              <span>Facebook</span>
              <strong><a href={business.facebookUrl} target="_blank" rel="noopener noreferrer">{business.facebookName}</a></strong>
            </li>
          </ul>
          <h3>Contact numbers</h3>
          <ul className="info">
            {business.contacts.map((c) => (
              <li key={c.id}><span>{c.carrier}</span><strong><a href={telHref(c.number)}>{c.number}</a></strong></li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="card">
          <h3>How ordering works</h3>
          <p className="mut">Choose products on this website and send an order request with your name and contact number. A Borgs branch contacts you to confirm availability, payment and pickup. The website does not process online payments or approve orders automatically.</p>
          <div className="btn-row">
            <Link className="btn" to="/products">Browse Products</Link>
            <Link className="btn dark" to="/branches">Find a Branch <Icon name="arrow" size={16} /></Link>
          </div>
        </Reveal>
      </div>
    </main>
  )
}
