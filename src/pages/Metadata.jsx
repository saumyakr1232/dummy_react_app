import { useState, useEffect } from 'react'

const LANGS = [
  { code: 'fr', label: '🇫🇷 Français (fr)' },
  { code: 'es', label: '🇪🇸 Español (es)' },
  { code: 'de', label: '🇩🇪 Deutsch (de)' },
  { code: 'ja', label: '🇯🇵 日本語 (ja)' },
  { code: 'zh', label: '🇨🇳 中文 (zh)' },
  { code: 'ar', label: '🇸🇦 العربية (ar)' },
  { code: 'en', label: '🇬🇧 English (en)' },
]

export default function Metadata() {
  const [currentLang, setCurrentLang] = useState(document.documentElement.lang)
  const [history, setHistory] = useState([{ lang: document.documentElement.lang, time: new Date().toLocaleTimeString() }])

  useEffect(() => {
    const obs = new MutationObserver(() => {
      const newLang = document.documentElement.lang
      setCurrentLang(newLang)
    })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    return () => obs.disconnect()
  }, [])

  const changeLang = (code) => {
    document.documentElement.lang = code
    setCurrentLang(code)
    setHistory(h => [{ lang: code, time: new Date().toLocaleTimeString() }, ...h].slice(0, 10))
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-blue">Test 7 — Métadonnées HTML</div>
        <h1>Attribut <code>lang</code> & Métadonnées</h1>
        <p>
          L'attribut <code>lang</code> sur <code>&lt;html&gt;</code> est le signal le plus fort pour la détection de langue par Chrome.
          Changez-le dynamiquement et observez si Chrome re-détecte la langue.
        </p>
        <div className="observe-box">
          <strong>À observer :</strong> Changez le <code>lang</code> ci-dessous. Chrome re-propose-t-il une traduction ?
          En général non — la détection se fait au chargement initial.
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Changer <code>document.documentElement.lang</code></h3>
          <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
            Cliquez pour changer l'attribut <code>lang</code> en temps réel :
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
            {LANGS.map(l => (
              <button
                key={l.code}
                className={currentLang === l.code ? 'btn-primary' : 'btn-secondary'}
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}
                onClick={() => changeLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div style={{ padding: '1rem', background: 'var(--surface2)', borderRadius: 8 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Valeur actuelle de lang :</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--heading)', fontFamily: 'ui-monospace, monospace' }}>
              "{currentLang}"
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Historique des changements</h3>
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {history.map((h, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}>
                <code style={{ color: 'var(--accent2)' }}>lang="{h.lang}"</code>
                <span style={{ color: 'var(--text-muted)' }}>{h.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Métadonnées de Langue en Place sur Cette Page</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--text-muted)' }}>Signal</th>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--text-muted)' }}>Valeur</th>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--text-muted)' }}>Priorité</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['<html lang>', currentLang, '🔴 Haute'],
              ['<meta http-equiv="content-language">', 'fr', '🟡 Moyenne'],
              ['HTTP Content-Language header', '(non applicable — dev server)', '🟡 Moyenne'],
              ['Analyse du contenu textuel', 'Français détecté', '🟢 Faible'],
              ['hreflang links', '(aucun sur cette page)', '🟢 Faible'],
            ].map(([signal, value, prio]) => (
              <tr key={signal} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.4rem' }}><code style={{ fontSize: '0.78rem' }}>{signal}</code></td>
                <td style={{ padding: '0.4rem', color: 'var(--text)' }}>{value}</td>
                <td style={{ padding: '0.4rem' }}>{prio}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Contenu de démonstration (en français)</h3>
        <p>
          La gastronomie française est reconnue dans le monde entier pour sa richesse et sa diversité.
          Des croissants dorés aux escargots de Bourgogne, en passant par le coq au vin et la bouillabaisse,
          chaque région a ses spécialités culinaires qui font la fierté des habitants.
        </p>
        <p>
          Paris, la capitale de la France, est souvent appelée "la Ville Lumière" en raison de son rôle
          dans le Siècle des Lumières et de son illumination précoce dans les rues au XIXème siècle.
        </p>
      </div>

      <div className="card">
        <h3>Le Meta Tag <code>content-language</code></h3>
        <pre>{`<!-- Dans index.html -->
<meta http-equiv="content-language" content="fr" />

<!-- Alternative -->
<meta name="language" content="French" />`}</pre>
        <p style={{ fontSize: '0.85rem', marginTop: '0.75rem' }}>
          Ces balises meta sont moins prioritaires que l'attribut <code>lang</code> sur <code>&lt;html&gt;</code>.
          Chrome les utilise comme confirmation, pas comme signal principal.
        </p>
      </div>
    </div>
  )
}
