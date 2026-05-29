import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'

const routes = [
  { path: '/static-text', label: 'Texte Statique', badge: 'badge-blue', icon: '📄', desc: 'Texte en français, espagnol, allemand et japonais. Chrome devrait détecter et proposer la traduction.' },
  { path: '/dynamic-content', label: 'Contenu Dynamique', badge: 'badge-green', icon: '⚡', desc: 'Contenu chargé après le rendu initial. Chrome retraduit-il le nouveau contenu ?' },
  { path: '/reconciliation-bug', label: 'Bug de Réconciliation React', badge: 'badge-red', icon: '💥', desc: 'Reproduit le crash célèbre quand Chrome enveloppe les nœuds texte dans des balises <font>.' },
  { path: '/forms', label: 'Formulaires', badge: 'badge-purple', icon: '📝', desc: 'Placeholders, labels, options de select — comment Chrome gère les éléments de formulaire ?' },
  { path: '/translation-attributes', label: 'Attributs de Traduction', badge: 'badge-yellow', icon: '🚫', desc: 'translate="no", class="notranslate", lang="en" — mécanismes officiels pour bloquer la traduction.' },
  { path: '/mixed-language', label: 'Langues Mixtes', badge: 'badge-orange', icon: '🌍', desc: 'Français, espagnol, japonais et arabe sur une même page. Chrome détecte quelle langue ?' },
  { path: '/metadata', label: 'Métadonnées HTML', badge: 'badge-blue', icon: '🏷️', desc: "Attribute lang sur <html>, meta tags — comment Chrome détecte la langue de la page ?" },
  { path: '/rich-content', label: 'Contenu Riche', badge: 'badge-green', icon: '🖼️', desc: 'Alt text, aria-label, SVG texte, title attribut, nombres et dates.' },
  { path: '/ssr-simulation', label: 'SSR vs CSR', badge: 'badge-purple', icon: '🔄', desc: 'HTML pré-rendu (dangerouslySetInnerHTML) vs rendu React normal — comportement de traduction différent.' },
]

export default function Home() {
  const [lang, setLang] = useState(document.documentElement.lang)

  useEffect(() => {
    const obs = new MutationObserver(() => setLang(document.documentElement.lang))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    return () => obs.disconnect()
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-blue">Laboratoire de Traduction Chrome</div>
        <h1 style={{ marginBottom: '0.75rem' }}>Traduction Automatique Chrome</h1>
        <p style={{ fontSize: '1rem', marginBottom: '1rem' }}>
          Cette application teste tous les scénarios de la traduction automatique de Chrome.
          La page est en <code>&lt;html lang="{lang}"&gt;</code> — Chrome devrait proposer de traduire en anglais.
        </p>
        <div className="observe-box">
          <strong>Comment déclencher :</strong> Ouvrez dans Chrome → une barre de traduction apparaît en bas à droite.
          Cliquez "Traduire en français" (ou votre langue). Ensuite naviguez entre les routes pour tester chaque cas.
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Routes de Test</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
        {routes.map(r => (
          <Link key={r.path} to={r.path} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ height: '100%', transition: 'border-color 0.15s', cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.3rem' }}>{r.icon}</span>
                <span className={`badge ${r.badge}`}>{r.label}</span>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>{r.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="card" style={{ marginTop: '2rem', background: 'rgba(124,106,247,0.06)' }}>
        <h3>Comment fonctionne la traduction Chrome ?</h3>
        <p style={{ fontSize: '0.88rem' }}>
          Chrome utilise Google Translate pour détecter et traduire les pages. Quand il traduit, il <strong>remplace les nœuds texte du DOM</strong> par des balises <code>&lt;font&gt;</code> enveloppant la traduction.
          Cela peut casser React si un composant s'attend à trouver un nœud texte là où se trouve maintenant un élément.
        </p>
        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          <li>Les routes changent sans recharger la page (SPA) — Chrome ne re-traduit pas automatiquement</li>
          <li>Le chargement paresseux (lazy loading) crée des chunks JS distincts visibles dans l'onglet Réseau</li>
          <li>Les attributs <code>translate="no"</code> et la classe <code>notranslate</code> sont respectés</li>
          <li>Les éléments <code>&lt;code&gt;</code> et <code>&lt;pre&gt;</code> sont ignorés nativement</li>
        </ul>
      </div>
    </div>
  )
}
