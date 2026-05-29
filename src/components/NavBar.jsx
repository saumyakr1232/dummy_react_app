import { NavLink } from 'react-router-dom'
import { useAuthToken } from '../hooks/useAuthToken'

const routes = [
  { path: '/', label: 'Accueil' },
  { path: '/static-text', label: 'Texte Statique' },
  { path: '/dynamic-content', label: 'Contenu Dynamique' },
  { path: '/reconciliation-bug', label: 'Bug React' },
  { path: '/forms', label: 'Formulaires' },
  { path: '/translation-attributes', label: 'Attributs' },
  { path: '/mixed-language', label: 'Langues Mixtes' },
  { path: '/metadata', label: 'Métadonnées' },
  { path: '/rich-content', label: 'Contenu Riche' },
  { path: '/ssr-simulation', label: 'SSR vs CSR' },
]

// Auth demo routes, grouped separately in the nav.
const authRoutes = [
  { path: '/public', label: 'Public' },
  { path: '/private', label: 'Privé' },
  { path: '/admin', label: 'Admin' },
  { path: '/user', label: 'User' },
  { path: '/token-inspector', label: 'Jetons' },
]

const linkStyle = ({ isActive }) => ({
  padding: '0.65rem 0.75rem',
  borderRadius: 6,
  fontSize: '0.78rem',
  fontWeight: 600,
  whiteSpace: 'nowrap',
  color: isActive ? 'var(--accent2)' : 'var(--text-muted)',
  background: isActive ? 'rgba(79,195,247,0.1)' : 'transparent',
  textDecoration: 'none',
  transition: 'all 0.15s',
  flexShrink: 0,
})

export default function NavBar() {
  const { isAuthenticated, account, login, logout } = useAuthToken()

  return (
    <nav style={{
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      padding: '0 1.5rem',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', gap: '0.25rem', overflowX: 'auto', paddingBottom: 2 }}>
        <span style={{ fontSize: '1.1rem', marginRight: '0.5rem', flexShrink: 0 }}>🌐</span>
        {routes.map(r => (
          <NavLink key={r.path} to={r.path} end={r.path === '/'} style={linkStyle}>
            {r.label}
          </NavLink>
        ))}

        <span style={{ width: 1, alignSelf: 'stretch', background: 'var(--border)', margin: '0 0.4rem', flexShrink: 0 }} />
        <span style={{ fontSize: '0.95rem', flexShrink: 0 }}>🔐</span>
        {authRoutes.map(r => (
          <NavLink key={r.path} to={r.path} style={linkStyle}>
            {r.label}
          </NavLink>
        ))}

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0, paddingLeft: '0.75rem' }}>
          {isAuthenticated ? (
            <>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {account?.name || account?.username}
              </span>
              <button className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }} onClick={logout}>
                Déconnexion
              </button>
            </>
          ) : (
            <button className="btn-primary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', whiteSpace: 'nowrap' }} onClick={login}>
              Se connecter
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}
