/** Shown while data loads, or when the backend cannot be reached. */
export default function ApiMessage({ loading, error }) {
  return (
    <main id="content">
      {error ? (
        <p className="notice">
          Could not load the data. Make sure XAMPP Apache and MySQL are running and the borgs-api folder is in htdocs, then refresh.
        </p>
      ) : (
        <p className="mut">{loading === false ? 'Nothing to show.' : 'Loading...'}</p>
      )}
    </main>
  )
}
