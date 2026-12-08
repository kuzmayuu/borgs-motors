import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useBusiness } from '../BusinessContext'
import { useFetch } from '../hooks'
import { mapEmbedUrl, telHref } from '../utils'
import { Reveal } from '../components/Reveal'
import ApiMessage from '../components/ApiMessage'

export default function Branches() {
  const { business } = useBusiness()
  const { data: branches, error, loading } = useFetch('/branches')
  const { hash } = useLocation()

  // jump to /branches#branch-2 once the cards exist
  useEffect(() => {
    if (branches && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [branches, hash])

  if (!branches) return <ApiMessage loading={loading} error={error} />

  return (
    <main id="content">
      <div className="page-head">
        <p className="eyebrow">Visit us</p>
        <h1>Branches &amp; Contact</h1>
        <p>{branches.length} branches in {business?.city ?? 'Davao City'}. Visit the one that is most convenient for you, or contact us using the numbers below.</p>
      </div>

      {business && (
        <div className="card">
          <h3>Contact us</h3>
          <div className="btn-row" style={{ margin: '10px 0' }}>
            {business.contacts.map((c) => (
              <a key={c.id} className="btn alt" href={telHref(c.number)}>{c.number} ({c.carrier})</a>
            ))}
          </div>
          <p className="mut">
            <a href={`mailto:${business.email}`}>{business.email}</a> ·{' '}
            <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer">{business.facebookName}</a>
          </p>
        </div>
      )}

      <div className="branch-grid">
        {branches.map((b, i) => (
          <Reveal as="article" key={b.id} id={`branch-${i + 1}`} className="card branch">
            <div className="branch-head">
              <span className="badge">{i + 1}</span>
              <h3>{b.name}</h3>
            </div>
            <iframe className="map" title={`Map of ${b.area} branch`} loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade" src={mapEmbedUrl(b.name, b.address)} />
            <ul className="info">
              <li><span>Address</span><strong>{b.address}</strong></li>
              <li>
                <span>Hours</span>
                {b.hours ? <strong>{b.hours}</strong> : <em className="mut">To be confirmed</em>}
              </li>
            </ul>
            {b.mapUrl && (
              <a className="btn" href={b.mapUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
            )}
          </Reveal>
        ))}
      </div>
    </main>
  )
}
