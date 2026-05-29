import ProtectedRoute from './ProtectedRoute'
import { useAuthToken } from '../hooks/useAuthToken'
import { hasGroupsOverage } from '../auth/roles'
import { trackException } from '../monitoring/appInsights'

// Gate that requires authentication AND membership in a specific role/group.
// Renders a 403 view if the signed-in user lacks the required role.
export default function RoleRoute({ requiredRole, children }) {
  return (
    <ProtectedRoute>
      <RoleGate requiredRole={requiredRole}>{children}</RoleGate>
    </ProtectedRoute>
  )
}

function RoleGate({ requiredRole, children }) {
  const { account, roles, hasRole } = useAuthToken()

  if (!hasRole(requiredRole)) {
    trackException(new Error('Access denied'), {
      requiredRole,
      userRoles: roles.join(',') || 'none',
    })
    return (
      <div className="page">
        <div className="page-header">
          <div className="badge badge-red">403 — Accès refusé</div>
          <h1>Accès refusé</h1>
          <p>
            Cette page nécessite le rôle <code>{requiredRole}</code>. Vos rôles :{' '}
            <code>{roles.length ? roles.join(', ') : 'aucun'}</code>.
          </p>
          {hasGroupsOverage(account) && (
            <div className="observe-box" style={{ marginTop: '1rem' }}>
              <strong>Groups overage :</strong> vous appartenez à trop de groupes pour que
              le jeton les contienne directement. En production, l'app interrogerait
              Microsoft Graph pour résoudre l'appartenance aux groupes.
            </div>
          )}
        </div>
      </div>
    )
  }

  return children
}
