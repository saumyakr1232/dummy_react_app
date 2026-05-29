import { useEffect, useState } from 'react'
import api from '../api/axios'

// Protected route (any signed-in user). Calls /api/me, which the backend only
// answers after validating the access token. The axios interceptor attaches
// the bearer token automatically.
export default function PrivatePage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .get('/api/me')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || err.message))
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-blue">Route protégée</div>
        <h1>Page privée</h1>
        <p>
          Réservée aux utilisateurs connectés. Appelle <code>GET /api/me</code> avec le
          jeton d'accès ; le serveur renvoie les claims qu'il a validés.
        </p>
      </div>

      {error && <div className="observe-box">Erreur : {error}</div>}
      {data && (
        <div className="card">
          <p style={{ marginTop: 0, color: 'var(--green)' }}>✓ {data.message}</p>
          <pre style={{ overflowX: 'auto', fontSize: '0.8rem' }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}
