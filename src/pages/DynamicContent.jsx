import { useState, useEffect } from 'react'

function AsyncSection() {
  const [status, setStatus] = useState('loading')
  const [text, setText] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setText("Ce contenu a été chargé de manière asynchrone après 2 secondes, simulant une réponse d'API. Chrome l'a-t-il traduit ?")
      setStatus('loaded')
    }, 2000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="card">
      <h3>⏱ Contenu Asynchrone (délai 2s)</h3>
      {status === 'loading' ? (
        <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Chargement en cours...</p>
      ) : (
        <>
          <p>{text}</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--green)' }}>✓ Contenu chargé à {new Date().toLocaleTimeString()}</p>
        </>
      )}
      <div className="observe-box">
        <strong>À observer :</strong> Chrome traduit-il ce texte s'il arrive <em>après</em> que la traduction a été appliquée ?
        En général : non — la traduction est un aller simple sur le HTML initial.
      </div>
    </div>
  )
}

function ToggleSection() {
  const [visible, setVisible] = useState(false)
  return (
    <div className="card">
      <h3>👁 Contenu Conditionnel (affichage/masquage)</h3>
      <button className="btn-primary" onClick={() => setVisible(v => !v)}>
        {visible ? 'Masquer le contenu' : 'Afficher le contenu'}
      </button>
      {visible && (
        <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--surface2)', borderRadius: 8 }}>
          <p>Ce contenu était masqué et vient d'être rendu dans le DOM. Sera-t-il traduit par Chrome ?</p>
          <p>Réponse attendue : <strong>non</strong>, sauf si Chrome a un observateur MutationObserver actif sur le DOM.</p>
        </div>
      )}
      <div className="observe-box" style={{ marginTop: '0.75rem' }}>
        <strong>À observer :</strong> Appliquez la traduction, <em>puis</em> cliquez pour afficher.
        Le nouveau contenu reste en français (non traduit).
      </div>
    </div>
  )
}

function CounterSection() {
  const [count, setCount] = useState(0)
  const labels = [
    'Zéro articles dans le panier',
    'Un article dans le panier',
    'Deux articles dans le panier',
    'Trois articles dans le panier',
    'Quatre articles dans le panier',
    'Cinq articles dans le panier',
  ]
  return (
    <div className="card">
      <h3>🔢 Texte Piloté par État</h3>
      <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--heading)', margin: '0.5rem 0' }}>
        {labels[Math.min(count, labels.length - 1)]}
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
        <button className="btn-secondary" onClick={() => setCount(c => Math.max(0, c - 1))}>−</button>
        <span style={{ padding: '0.5rem 1rem', background: 'var(--surface2)', borderRadius: 6, minWidth: 40, textAlign: 'center' }}>{count}</span>
        <button className="btn-secondary" onClick={() => setCount(c => Math.min(5, c + 1))}>+</button>
      </div>
      <div className="observe-box" style={{ marginTop: '0.75rem' }}>
        <strong>À observer :</strong> Traduisez la page, puis changez le compteur. React re-rend le texte (en français) — Chrome ne retraduit pas les mises à jour d'état React.
      </div>
    </div>
  )
}

function IncrementalList() {
  const [items, setItems] = useState(['Premier élément chargé initialement'])

  const addItem = () => {
    const additions = [
      'Deuxième élément ajouté dynamiquement',
      'Troisième élément inséré via setState',
      'Quatrième élément — le DOM a muté',
      'Cinquième élément — Chrome l\'a-t-il vu ?',
    ]
    const next = additions[items.length - 1]
    if (next) setItems(prev => [...prev, next])
  }

  return (
    <div className="card">
      <h3>📋 Liste Incrémentale</h3>
      <ul style={{ paddingLeft: '1.2rem', marginBottom: '0.75rem' }}>
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
      <button className="btn-secondary" onClick={addItem} disabled={items.length >= 5}>
        Ajouter un élément
      </button>
      <div className="observe-box" style={{ marginTop: '0.75rem' }}>
        <strong>À observer :</strong> Traduisez d'abord, puis ajoutez des éléments. Les nouveaux éléments apparaissent en français (non traduits) au milieu d'une liste traduite.
      </div>
    </div>
  )
}

export default function DynamicContent() {
  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-green">Test 2 — Contenu Dynamique</div>
        <h1>Contenu Dynamique & Lazy Loading</h1>
        <p>
          Chrome effectue la traduction <strong>une seule fois</strong> sur le HTML initial.
          Le contenu injecté après coup (via React state, setTimeout, etc.) n'est généralement <strong>pas retraduit</strong>.
        </p>
        <div className="observe-box">
          <strong>Procédure :</strong> Chargez la page → acceptez la traduction Chrome → interagissez avec chaque section ci-dessous.
        </div>
      </div>

      <AsyncSection />
      <ToggleSection />
      <CounterSection />
      <IncrementalList />

      <div className="card" style={{ background: 'rgba(76,175,130,0.06)' }}>
        <h3>💡 Résumé du comportement</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--text-muted)' }}>Scénario</th>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--text-muted)' }}>Traduit ?</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Texte au premier rendu', '✅ Oui'],
              ['Contenu après setTimeout', '❌ Non (généralement)'],
              ['Contenu conditionnel toggle', '❌ Non'],
              ['Mise à jour de state React', '❌ Non'],
              ['Nouveaux items de liste', '❌ Non'],
            ].map(([scenario, result]) => (
              <tr key={scenario} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.4rem' }}>{scenario}</td>
                <td style={{ padding: '0.4rem' }}>{result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
