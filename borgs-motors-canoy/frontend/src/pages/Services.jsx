import { Link } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { useFetch } from '../hooks'
import { telHref } from '../utils'
import Icon from '../components/Icons'
import { Reveal } from '../components/Reveal'
import ApiMessage from '../components/ApiMessage'

const ICONS = ['wrench', 'gear', 'shield']

export default function Services() {
  const { business } = useBusiness()
  const { data: services, error, loading } = useFetch('/services')
  if (!services) return <ApiMessage loading={loading} error={error} />

  const main = services.filter((s) => s.isMain)
  const jobs = services.filter((s) => !s.isMain)
  const phone = business?.contacts?.[0]

  return (
    <main id="content">
      <div className="page-head">
        <p className="eyebrow">Keep your ride in top condition</p>
        <h1>Our Services</h1>
        <p>We also accept motorcycle repairs, reconditioning and overhaul.</p>
      </div>

      <div className="row">
        {main.map((s, i) => (
          <Reveal key={s.id} className="card svc-card">
            <span className="svc-ic"><Icon name={ICONS[i % ICONS.length]} size={28} /></span>
            <h3>{s.name}</h3>
            <p className="mut">{s.description}</p>
            <Link className="btn" to={`/book?service=${s.id}`}>Book this service</Link>
          </Reveal>
        ))}
      </div>

      {jobs.length > 0 && (
        <Reveal className="card jobs">
          <h2>Typical jobs</h2>
          <ul className="checks dark">
            {jobs.map((s) => <li key={s.id}><Icon name="check" size={18} /> {s.name}</li>)}
          </ul>
        </Reveal>
      )}

      <Reveal as="section" className="cta">
        <div>
          <h2>Need a service?</h2>
          <p>Visit or call any of our branches. Our staff will confirm what your motorcycle needs.</p>
        </div>
        <div className="btn-row">
          <Link className="btn" to="/book">Book a Service</Link>
          <Link className="btn dark" to="/branches">Find a Branch</Link>
          {phone && <a className="btn dark" href={telHref(phone.number)}><Icon name="phone" size={16} /> {phone.number}</a>}
        </div>
      </Reveal>
    </main>
  )
}
