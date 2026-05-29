import { useEffect, useState } from 'react'
import api from '../api/axios'
import { trackEvent } from '../monitoring/appInsights'

// User-role route (RoleRoute requiredRole=USER). Calls /api/user/data which the
// backend authorizes by the 'groups' claim.
export default function UserPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    trackEvent('role_page_view', { page: 'user' })
    api
      .get('/api/user/data')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || err.message))
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-purple">Rôle : user</div>
        <h1>Espace utilisateur</h1>
        <p>
          Accessible aux membres du groupe <strong>user</strong>. Appelle{' '}
          <code>GET /api/user/data</code>.
        </p>
      </div>

      {error && <div className="observe-box">Erreur : {error}</div>}
      {data && (
        <div className="card">
          <p style={{ marginTop: 0, color: 'var(--green)' }}>✓ {data.message}</p>
          <h3>Mon tableau de bord</h3>
          <ul>
            <li>Tâches assignées : {data.dashboard.tasks_assigned}</li>
            <li>Tâches terminées : {data.dashboard.tasks_completed}</li>
            <li>Prochaine échéance : {data.dashboard.next_deadline}</li>
          </ul>
        </div>
      )}
    </div>
  )
}
