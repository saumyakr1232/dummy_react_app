import { useState } from 'react'

export default function RichContent() {
  const [altInspected, setAltInspected] = useState(false)

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-green">Test 8 — Contenu Riche</div>
        <h1>Éléments Spéciaux & Cas Limites</h1>
        <p>
          Texte dans des SVG, attributs <code>title</code> et <code>aria-label</code>, images avec alt en français, nombres, dates — comment Chrome les gère-t-il ?
        </p>
        <div className="observe-box">
          <strong>Procédure :</strong> Traduisez la page et inspectez chaque section. Certains attributs sont traduits, d'autres non.
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Images & Texte Alt</h3>
          <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
            L'attribut <code>alt</code> des images est-il traduit ?
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 80, height: 80, background: 'var(--surface2)', border: '2px dashed var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                🌅
              </div>
              <p style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: 'var(--text-muted)' }}>alt="Coucher de soleil sur la mer"</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 80, height: 80, background: 'var(--surface2)', border: '2px dashed var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                🏔️
              </div>
              <p style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: 'var(--text-muted)' }}>alt="Montagne enneigée"</p>
            </div>
          </div>
          <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Coucher de soleil sur la mer" width="1" height="1" />
          <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Montagne enneigée" width="1" height="1" />
          <button className="btn-secondary" style={{ marginTop: '0.75rem', fontSize: '0.8rem' }} onClick={() => setAltInspected(v => !v)}>
            {altInspected ? 'Masquer' : 'Inspecter'} les alts
          </button>
          {altInspected && (
            <div className="observe-box" style={{ marginTop: '0.75rem' }}>
              <strong>Résultat :</strong> Chrome ne traduit généralement <strong>pas</strong> les attributs <code>alt</code> des images.
              Le texte alt reste en français même après traduction.
            </div>
          )}
        </div>

        <div className="card">
          <h3>Attribut <code>title</code> (Tooltip)</h3>
          <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
            Survolez les éléments pour voir leurs tooltips. Sont-ils traduits ?
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span title="Ceci est un tooltip en français" style={{ padding: '0.5rem 1rem', background: 'var(--surface2)', borderRadius: 6, cursor: 'help', borderBottom: '2px dotted var(--accent2)' }}>
              Survolez-moi (title en français)
            </span>
            <span title="This tooltip is in English" style={{ padding: '0.5rem 1rem', background: 'var(--surface2)', borderRadius: 6, cursor: 'help', borderBottom: '2px dotted var(--green)' }}>
              Hover me (title en anglais)
            </span>
            <button className="btn-secondary" title="Cliquez pour effectuer une action importante" style={{ marginTop: '0.5rem' }}>
              Bouton avec title en français
            </button>
          </div>
          <div className="observe-box" style={{ marginTop: '0.75rem' }}>
            <strong>Résultat attendu :</strong> Chrome traduit <em>parfois</em> les attributs <code>title</code> mais ce comportement est incohérent selon les versions.
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Texte SVG</h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
          Les éléments <code>&lt;text&gt;</code> dans un SVG inline — Chrome les traduit-il ?
        </p>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>SVG avec texte français :</p>
            <svg width="220" height="80" style={{ background: 'var(--surface2)', borderRadius: 8 }}>
              <text x="110" y="28" textAnchor="middle" fill="var(--accent2)" fontSize="14" fontWeight="bold">Bonjour le monde</text>
              <text x="110" y="52" textAnchor="middle" fill="var(--text-muted)" fontSize="11">Texte dans un SVG</text>
              <text x="110" y="70" textAnchor="middle" fill="var(--green)" fontSize="10">Sera-t-il traduit ?</text>
            </svg>
          </div>
          <div className="observe-box" style={{ flex: 1, minWidth: 180, alignSelf: 'center' }}>
            <strong>Résultat :</strong> Chrome <strong>ne traduit pas</strong> le texte dans les SVG. Les éléments SVG sont ignorés par le traducteur.
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Attribut <code>aria-label</code> & Accessibilité</h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
          Les attributs d'accessibilité en français — traduits par Chrome ?
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button aria-label="Fermer la fenêtre" className="btn-secondary" style={{ fontSize: '1.2rem', padding: '0.5rem 0.75rem' }}>✕</button>
          <button aria-label="Ajouter au panier" className="btn-primary">🛒 Ajouter</button>
          <button aria-label="Partager sur les réseaux sociaux" className="btn-secondary">⬆ Partager</button>
        </div>
        <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--surface2)', borderRadius: 8, fontSize: '0.82rem' }}>
          <strong>aria-label visible :</strong>
          <ul style={{ paddingLeft: '1.2rem', marginTop: '0.3rem' }}>
            <li>Fermer la fenêtre</li>
            <li>Ajouter au panier</li>
            <li>Partager sur les réseaux sociaux</li>
          </ul>
        </div>
        <div className="observe-box" style={{ marginTop: '0.75rem' }}>
          <strong>Résultat :</strong> Chrome ne traduit <strong>pas</strong> les attributs <code>aria-label</code>. Ils restent en français pour les lecteurs d'écran.
        </div>
      </div>

      <div className="card">
        <h3>Nombres, Dates & Symboles</h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
          Chrome traduit-il les nombres, les formats de date ou les symboles monétaires ?
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
          {[
            { label: 'Nombre entier', value: '1 234 567' },
            { label: 'Nombre décimal (fr)', value: '3,14159' },
            { label: 'Prix en euros', value: '49,99 €' },
            { label: 'Date longue', value: '23 mai 2026' },
            { label: 'Heure', value: '14h30' },
            { label: 'Pourcentage', value: '87,3 %' },
            { label: 'Température', value: '−5 °C' },
            { label: 'Distance', value: '42,195 km' },
          ].map(({ label, value }) => (
            <div key={label} style={{ padding: '0.6rem 0.75rem', background: 'var(--surface2)', borderRadius: 8 }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.15rem' }}>{label}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--heading)', fontFamily: 'ui-monospace, monospace' }}>{value}</div>
            </div>
          ))}
        </div>
        <div className="observe-box" style={{ marginTop: '0.75rem' }}>
          <strong>Résultat :</strong> Chrome ne traduit pas les chiffres ni les symboles.
          Les formats régionaux (virgule vs point) restent tels quels après traduction.
        </div>
      </div>

      <div className="card">
        <h3>Pseudo-éléments CSS (<code>::before</code> / <code>::after</code>)</h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
          Le contenu généré par CSS via <code>content:</code> — Chrome peut-il le voir et le traduire ?
        </p>
        <style>{`
          .pseudo-demo::before { content: "↳ Contenu avant (CSS) : "; color: var(--accent2); font-weight: 600; }
          .pseudo-demo::after { content: " ← Contenu après (CSS)"; color: var(--orange); }
        `}</style>
        <p className="pseudo-demo" style={{ padding: '0.75rem', background: 'var(--surface2)', borderRadius: 8 }}>
          Texte principal du paragraphe
        </p>
        <div className="observe-box" style={{ marginTop: '0.75rem' }}>
          <strong>Résultat :</strong> Chrome ne traduit <strong>pas</strong> le contenu CSS (<code>::before</code> / <code>::after</code>). Ce contenu n'existe pas dans le DOM — Chrome n'y a pas accès.
        </div>
      </div>
    </div>
  )
}
