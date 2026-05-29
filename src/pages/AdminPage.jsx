import { useEffect, useState } from 'react'
import api from '../api/axios'
import { trackEvent } from '../monitoring/appInsights'

// Admin-only route (RoleRoute requiredRole=ADMIN). Calls /api/admin/data which
// the backend authorizes by the 'groups' claim.
export default function AdminPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    trackEvent('role_page_view', { page: 'admin' })
    api
      .get('/api/admin/data')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || err.message))
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-red">Rôle : admin</div>
        <h1>Tableau de bord administrateur</h1>
        <p>
          Accessible uniquement aux membres du groupe <strong>admin</strong>. Appelle{' '}
          <code>GET /api/admin/data</code>.
        </p>
      </div>

      {error && <div className="observe-box">Erreur : {error}</div>}
      {data && (
        <div className="card">
          <p style={{ marginTop: 0, color: 'var(--green)' }}>✓ {data.message}</p>
          <h3>Métriques</h3>
          <ul>
            <li>Utilisateurs : {data.metrics.total_users}</li>
            <li>Sessions actives : {data.metrics.active_sessions}</li>
            <li>Taux d'erreur : {data.metrics.error_rate}</li>
            <li>Revenu (mois) : {data.metrics.revenue_mtd} €</li>
          </ul>
          <h3>Journal d'audit</h3>
          <ul>
            {data.audit_log.map((entry, i) => (
              <li key={i}>
                <code>{entry.actor}</code> — {entry.action} ({entry.at})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
