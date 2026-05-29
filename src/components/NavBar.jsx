import { NavLink } from 'react-router-dom'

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

export default function NavBar() {
  return (
    <nav style={{
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      padding: '0 1.5rem',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', alignItems: 'center', gap: '0.25rem', overflowX: 'auto', paddingBottom: 2 }}>
        <span style={{ fontSize: '1.1rem', marginRight: '0.5rem', flexShrink: 0 }}>🌐</span>
        {routes.map(r => (
          <NavLink
            key={r.path}
            to={r.path}
            end={r.path === '/'}
            style={({ isActive }) => ({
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
            })}
          >
            {r.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
