import { Link } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { telHref } from '../utils'
import { Reveal } from '../components/Reveal'
import ApiMessage from '../components/ApiMessage'

export default function About() {
  const { business, error } = useBusiness()
  if (!business) return <ApiMessage error={error} />

  return (
    <main id="content">
      <h2>About {business.name}</h2>

      <Reveal className="card about">
        <img className="ban" src="/images/about-banner.jpg" alt={business.fullName} />
        {business.about.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </Reveal>

      <div className="two">
        <Reveal className="card">
          <b>Business information</b>
          <ul className="info">
            <li><span>🏪 Business</span><strong>{business.fullName}</strong></li>
            <li><span>📍 Based in</span><strong>{business.city}</strong></li>
            <li><span>✉️ Email</span><strong><a href={`mailto:${business.email}`}>{business.email}</a></strong></li>
            <li>
              <span>👍 Facebook</span>
              <strong><a href={business.facebookUrl} target="_blank" rel="noopener noreferrer">{business.facebookName}</a></strong>
            </li>
          </ul>
          <b>Contact numbers</b>
          <ul className="info">
            {business.contacts.map((c) => (
              <li key={c.id}><span>📞 {c.carrier}</span><strong><a href={telHref(c.number)}>{c.number}</a></strong></li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="card">
          <b>How ordering works</b>
          <p className="mut">Choose products on this website and send an order request with your name and contact number. A Borg's branch contacts you to confirm availability, payment and pickup. The website does not process online payments or approve orders automatically.</p>
          <Link className="btn" to="/branches">Find a branch</Link>
        </Reveal>
      </div>
    </main>
  )
}
