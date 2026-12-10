/** Shown while data loads, or when the backend cannot be reached. */
export default function ApiMessage({ loading, error }) {
  return (
    <main id="content">
      {error ? (
        <p className="notice">
          Could not load the data. Make sure the Spring Boot backend is running and MySQL is started in XAMPP, then refresh.
        </p>
      ) : (
        <p className="mut">{loading === false ? 'Nothing to show.' : 'Loading...'}</p>
      )}
    </main>
  )
}
