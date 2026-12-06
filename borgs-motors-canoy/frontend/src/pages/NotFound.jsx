import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main id="content">
      <section className="err">
        <div className="err-code">404</div>
        <h1>Page not found</h1>
        <p className="mut">The page you are looking for does not exist or is not available yet.</p>
        <p>
          <Link className="btn" to="/">Back to Home</Link>{' '}
          <Link className="btn alt" to="/branches">Find a branch</Link>
        </p>
      </section>
    </main>
  )
}
