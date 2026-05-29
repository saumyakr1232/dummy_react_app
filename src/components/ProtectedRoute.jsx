import { useAuthToken } from '../hooks/useAuthToken'

// Gate that requires the user to be signed in. If not authenticated it renders
// a sign-in prompt rather than auto-redirecting, so the user keeps control.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, login } = useAuthToken()

  if (!isAuthenticated) {
    return (
      <div className="page">
        <div className="page-header">
          <div className="badge badge-yellow">Authentification requise</div>
          <h1>Connexion nécessaire</h1>
          <p>Cette page est protégée. Connectez-vous avec votre compte Microsoft pour continuer.</p>
          <button className="btn-primary" onClick={login} style={{ marginTop: '0.5rem' }}>
            Se connecter avec Microsoft
          </button>
        </div>
      </div>
    )
  }

  return children
}
