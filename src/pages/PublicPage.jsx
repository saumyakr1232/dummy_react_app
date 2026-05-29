import { useEffect, useState } from 'react'
import api from '../api/axios'

// Public route: fetches /api/public WITHOUT a token (skipAuth) to show that
// unauthenticated requests work.
export default function PublicPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .get('/api/public', { skipAuth: true })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-green">Route publique</div>
        <h1>Page publique</h1>
        <p>
          Accessible sans connexion. Cette page appelle <code>GET /api/public</code> sans
          jeton — le serveur répond à tout le monde.
        </p>
      </div>

      {error && <div className="observe-box">Erreur : {error}</div>}
      {data && (
        <div className="card">
          <p style={{ marginTop: 0 }}>{data.message}</p>
          <ul>
            {data.items.map((item) => (
              <li key={item.id}>
                {item.name} — {item.price} €
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
