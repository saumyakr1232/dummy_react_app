import { useState, useRef, useEffect, Component } from 'react'

// ───────────────────────────────────────────────────────────────────
// Error boundary — catches the crash and shows the React error
// ───────────────────────────────────────────────────────────────────
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    this.setState({ info })
    console.error('[ErrorBoundary]', this.props.label, error, info)
  }
  reset = () => this.setState({ error: null, info: null })
  render() {
    if (this.state.error) {
      return (
        <div className="error-box">
          <strong>💥 React a planté !</strong>
          <pre style={{ marginTop: '0.5rem', fontSize: '0.72rem', whiteSpace: 'pre-wrap', color: 'var(--red)' }}>
            {this.state.error.name}: {this.state.error.message}
          </pre>
          {this.state.info?.componentStack && (
            <details style={{ marginTop: '0.5rem' }}>
              <summary style={{ cursor: 'pointer', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Stack du composant</summary>
              <pre style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{this.state.info.componentStack}</pre>
            </details>
          )}
          <button className="btn-danger" style={{ marginTop: '0.75rem' }} onClick={this.reset}>
            Réinitialiser
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

// ───────────────────────────────────────────────────────────────────
// Helper: simulate Chrome translation by wrapping text nodes in <font>
// This mimics exactly what Chrome does when it translates.
// ───────────────────────────────────────────────────────────────────
function fakeChromeTranslate(rootEl) {
  if (!rootEl || rootEl.dataset.faked === 'true') return 0
  let count = 0
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT
      const parentTag = node.parentElement?.tagName
      if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'CODE' || parentTag === 'PRE') {
        return NodeFilter.FILTER_REJECT
      }
      return NodeFilter.FILTER_ACCEPT
    }
  })
  const texts = []
  while (walker.nextNode()) texts.push(walker.currentNode)
  texts.forEach(t => {
    const outer = document.createElement('font')
    outer.setAttribute('style', 'vertical-align: inherit;')
    const inner = document.createElement('font')
    inner.setAttribute('style', 'vertical-align: inherit;')
    inner.textContent = '[T]' + t.nodeValue
    outer.appendChild(inner)
    t.parentNode.replaceChild(outer, t)
    count++
  })
  rootEl.dataset.faked = 'true'
  return count
}

// Reusable scenario card with simulate + trigger buttons
function ScenarioCard({ id, title, code, explanation, errorType, children, triggerLabel, onTrigger }) {
  const containerRef = useRef(null)
  const [translatedCount, setTranslatedCount] = useState(0)

  const handleSimulate = () => {
    const n = fakeChromeTranslate(containerRef.current)
    setTranslatedCount(n)
  }

  return (
    <div className="card" style={{ borderColor: 'rgba(242,108,108,0.25)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <h3 style={{ color: 'var(--red)', margin: 0 }}>{title}</h3>
        <span className="tag tag-no-translate" style={{ flexShrink: 0 }}>{errorType}</span>
      </div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{explanation}</p>
      <pre style={{ fontSize: '0.78rem', marginBottom: '0.75rem' }}>{code}</pre>

      <div ref={containerRef} style={{ padding: '0.85rem', background: 'var(--surface2)', borderRadius: 8, marginBottom: '0.75rem', border: '1px dashed var(--border)' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          ▼ Zone de rendu {translatedCount > 0 && <span style={{ color: 'var(--yellow)' }}>(traduit · {translatedCount} nœuds enveloppés)</span>}
        </div>
        <ErrorBoundary label={id}>
          {children}
        </ErrorBoundary>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="btn-secondary" onClick={handleSimulate} disabled={translatedCount > 0} style={{ fontSize: '0.8rem' }}>
          {translatedCount > 0 ? '✓ Traduction simulée' : '1️⃣  Simuler la traduction Chrome'}
        </button>
        <button className="btn-danger" onClick={onTrigger} style={{ fontSize: '0.8rem' }}>
          2️⃣  {triggerLabel}
        </button>
      </div>
    </div>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 1 — Conditional text node (removeChild crash)
// ───────────────────────────────────────────────────────────────────
function Scenario1() {
  const [flag, setFlag] = useState(false)
  return (
    <ScenarioCard
      id="s1"
      title="1. Texte conditionnel direct"
      errorType="removeChild"
      explanation="Le pattern le plus courant. React tente de remplacer un nœud texte que Chrome a enveloppé dans <font>."
      code={`<p>{flag ? "Texte A" : "Texte B"}</p>`}
      triggerLabel="Basculer le texte"
      onTrigger={() => setFlag(f => !f)}
    >
      <p style={{ margin: 0 }}>{flag ? "Texte A — état initial du composant" : "Texte B — état alternatif après bascule"}</p>
    </ScenarioCard>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 2 — Mixed text + element siblings (insertBefore crash)
// ───────────────────────────────────────────────────────────────────
function Scenario2() {
  const [showMiddle, setShowMiddle] = useState(false)
  return (
    <ScenarioCard
      id="s2"
      title="2. Texte + élément en frères"
      errorType="insertBefore"
      explanation="Quand un élément est inséré entre deux nœuds texte, React appelle insertBefore avec un texte de référence que Chrome a remplacé."
      code={`<p>
  Texte avant
  {showMiddle && <strong>milieu</strong>}
  Texte après
</p>`}
      triggerLabel="Insérer l'élément du milieu"
      onTrigger={() => setShowMiddle(s => !s)}
    >
      <p style={{ margin: 0 }}>
        Texte avant
        {showMiddle && <strong style={{ color: 'var(--accent2)' }}> milieu </strong>}
        Texte après
      </p>
    </ScenarioCard>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 3 — List reorder (insertBefore crash)
// ───────────────────────────────────────────────────────────────────
function Scenario3() {
  const [items, setItems] = useState([
    { id: 1, label: 'Premier élément de la liste' },
    { id: 2, label: 'Deuxième élément de la liste' },
    { id: 3, label: 'Troisième élément de la liste' },
  ])

  const shuffle = () => {
    setItems(prev => [...prev].reverse())
  }

  return (
    <ScenarioCard
      id="s3"
      title="3. Réordonnancement de liste"
      errorType="insertBefore"
      explanation="Quand React réordonne une liste, il appelle insertBefore sur les éléments. Si leur contenu texte a été enveloppé par Chrome, ça casse."
      code={`{items.map(i => (
  <li key={i.id}>{i.label}</li>
))}`}
      triggerLabel="Inverser l'ordre"
      onTrigger={shuffle}
    >
      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
        {items.map(i => (
          <li key={i.id}>{i.label}</li>
        ))}
      </ul>
    </ScenarioCard>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 4 — Element prepended before text (insertBefore crash)
// ───────────────────────────────────────────────────────────────────
function Scenario4() {
  const [hasIcon, setHasIcon] = useState(false)
  return (
    <ScenarioCard
      id="s4"
      title="4. Élément ajouté avant du texte"
      errorType="insertBefore"
      explanation="Très courant dans les UI : ajouter dynamiquement une icône avant un label déclenche insertBefore sur le nœud texte du label."
      code={`<div>
  {hasIcon && <span>🔔</span>}
  Notifications activées
</div>`}
      triggerLabel="Basculer l'icône"
      onTrigger={() => setHasIcon(h => !h)}
    >
      <div style={{ margin: 0 }}>
        {hasIcon && <span style={{ marginRight: 4 }}>🔔</span>}
        Notifications activées sur votre compte
      </div>
    </ScenarioCard>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 5 — Multiple interpolations adjacent
// ───────────────────────────────────────────────────────────────────
function Scenario5() {
  const [name, setName] = useState('Alice')
  const [count, setCount] = useState(3)
  return (
    <ScenarioCard
      id="s5"
      title="5. Multiples interpolations dans un texte"
      errorType="removeChild / insertBefore"
      explanation="Les expressions JSX adjacentes créent plusieurs nœuds texte séparés. Mettre à jour l'un d'eux après traduction casse car les autres sont enveloppés."
      code={`<p>Bonjour {name}, vous avez {count} messages</p>`}
      triggerLabel="Changer name et count"
      onTrigger={() => {
        const names = ['Alice', 'Bob', 'Carol', 'David', 'Eve']
        setName(n => names[(names.indexOf(n) + 1) % names.length])
        setCount(c => c + 1)
      }}
    >
      <p style={{ margin: 0 }}>
        Bonjour {name}, vous avez {count} nouveaux messages dans votre boîte de réception
      </p>
    </ScenarioCard>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 6 — Fragment with mixed text and elements
// ───────────────────────────────────────────────────────────────────
function Scenario6() {
  const [expanded, setExpanded] = useState(false)
  return (
    <ScenarioCard
      id="s6"
      title="6. Fragment avec texte + élément"
      errorType="insertBefore"
      explanation="Les fragments React (<>...</>) introduisent des nœuds texte au niveau parent. Toggle d'un élément voisin casse."
      code={`<div>
  <>
    Description courte du produit
    {expanded && <p>Détails supplémentaires...</p>}
  </>
</div>`}
      triggerLabel="Développer / Réduire"
      onTrigger={() => setExpanded(e => !e)}
    >
      <div style={{ margin: 0 }}>
        <>
          Description courte du produit qui apparaît toujours
          {expanded && <p style={{ marginTop: 6, color: 'var(--text-muted)' }}>Détails supplémentaires révélés au clic</p>}
        </>
      </div>
    </ScenarioCard>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 7 — The SAFE version using <span> wrappers
// ───────────────────────────────────────────────────────────────────
function ScenarioSafe() {
  const [flag, setFlag] = useState(false)
  const containerRef = useRef(null)
  const [translatedCount, setTranslatedCount] = useState(0)

  const handleSimulate = () => {
    const n = fakeChromeTranslate(containerRef.current)
    setTranslatedCount(n)
  }

  return (
    <div className="card" style={{ borderColor: 'rgba(76,175,130,0.3)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <h3 style={{ color: 'var(--green)', margin: 0 }}>✅ Version corrigée — Wrap dans &lt;span&gt;</h3>
        <span className="tag tag-translates" style={{ flexShrink: 0 }}>Pas de crash</span>
      </div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
        En enveloppant chaque branche conditionnelle dans un &lt;span&gt;, React possède un élément stable. Chrome enveloppe à l'intérieur — React ne perd pas la référence.
      </p>
      <pre style={{ fontSize: '0.78rem', marginBottom: '0.75rem' }}>{`<p>{flag ? <span>Texte A</span> : <span>Texte B</span>}</p>`}</pre>

      <div ref={containerRef} style={{ padding: '0.85rem', background: 'var(--surface2)', borderRadius: 8, marginBottom: '0.75rem', border: '1px dashed var(--border)' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          ▼ Zone de rendu {translatedCount > 0 && <span style={{ color: 'var(--green)' }}>(traduit · {translatedCount} nœuds enveloppés — pas de crash !)</span>}
        </div>
        <ErrorBoundary label="safe">
          <p style={{ margin: 0 }}>
            {flag
              ? <span>Texte A — état initial du composant</span>
              : <span>Texte B — état alternatif après bascule</span>}
          </p>
        </ErrorBoundary>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="btn-secondary" onClick={handleSimulate} disabled={translatedCount > 0} style={{ fontSize: '0.8rem' }}>
          {translatedCount > 0 ? '✓ Traduction simulée' : '1️⃣  Simuler la traduction Chrome'}
        </button>
        <button className="btn-success" onClick={() => setFlag(f => !f)} style={{ fontSize: '0.8rem' }}>
          2️⃣  Basculer le texte (sûr ✓)
        </button>
      </div>
    </div>
  )
}

// ───────────────────────────────────────────────────────────────────
// Scenario 8 — translate="no" opt-out
// ───────────────────────────────────────────────────────────────────
function ScenarioOptOut() {
  const [flag, setFlag] = useState(false)
  const containerRef = useRef(null)
  const [translatedCount, setTranslatedCount] = useState(0)

  return (
    <div className="card" style={{ borderColor: 'rgba(76,175,130,0.3)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <h3 style={{ color: 'var(--green)', margin: 0 }}>✅ Solution alternative — translate="no"</h3>
        <span className="tag tag-translates" style={{ flexShrink: 0 }}>Bloque la traduction</span>
      </div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
        En ajoutant <code>translate="no"</code> au conteneur, Chrome ignore complètement cette zone. Aucun &lt;font&gt; n'est inséré.
      </p>
      <pre style={{ fontSize: '0.78rem', marginBottom: '0.75rem' }}>{`<p translate="no">{flag ? "Texte A" : "Texte B"}</p>`}</pre>

      <div ref={containerRef} style={{ padding: '0.85rem', background: 'var(--surface2)', borderRadius: 8, marginBottom: '0.75rem', border: '1px dashed var(--border)' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          ▼ Zone de rendu {translatedCount > 0 && <span style={{ color: 'var(--green)' }}>(simulation tentée — {translatedCount} nœuds (zone protégée par translate="no" si vrai Chrome))</span>}
        </div>
        <ErrorBoundary label="opt-out">
          <p translate="no" style={{ margin: 0 }}>
            {flag ? 'Texte A — protégé contre la traduction' : 'Texte B — protégé contre la traduction'}
          </p>
        </ErrorBoundary>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="btn-secondary" onClick={() => {
          const n = fakeChromeTranslate(containerRef.current)
          setTranslatedCount(n)
        }} disabled={translatedCount > 0} style={{ fontSize: '0.8rem' }}>
          {translatedCount > 0 ? '✓ Simulation tentée' : '1️⃣  Simuler la traduction Chrome'}
        </button>
        <button className="btn-success" onClick={() => setFlag(f => !f)} style={{ fontSize: '0.8rem' }}>
          2️⃣  Basculer le texte
        </button>
      </div>
      <div className="observe-box" style={{ marginTop: '0.75rem', fontSize: '0.78rem' }}>
        <strong>Note :</strong> notre fonction de simulation locale enveloppe quand même (à des fins de démo).
        Le vrai Chrome respecte <code>translate="no"</code> et ne touche pas à cette zone.
      </div>
    </div>
  )
}

// ───────────────────────────────────────────────────────────────────
// Main page
// ───────────────────────────────────────────────────────────────────
export default function ReconciliationBug() {
  useEffect(() => {
    const handler = (e) => {
      if (e.message?.includes('insertBefore') || e.message?.includes('removeChild') || e.message?.includes('NotFoundError')) {
        console.log('%c[Chrome Translation Bug]', 'color: #f26c6c; font-weight: bold', 'Caught:', e.message)
      }
    }
    window.addEventListener('error', handler)
    return () => window.removeEventListener('error', handler)
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-red">Test 3 — Bug de Réconciliation React</div>
        <h1>Reproduction du Bug Chrome Translate + React</h1>
        <p>
          6 scénarios qui déclenchent l'erreur <code style={{ color: 'var(--red)' }}>NotFoundError: Failed to execute 'insertBefore' on 'Node'</code>
          {' '}ou <code style={{ color: 'var(--red)' }}>removeChild</code>. Chaque scénario a un bouton "Simuler la traduction" pour reproduire sans dépendre de Chrome.
        </p>
        <div className="observe-box">
          <strong>Procédure pour chaque scénario :</strong>
          <ol style={{ marginTop: '0.4rem', paddingLeft: '1.2rem', fontSize: '0.85rem' }}>
            <li>Cliquez "<strong>Simuler la traduction Chrome</strong>" — enveloppe les nœuds texte dans <code>&lt;font&gt;</code></li>
            <li>Cliquez le bouton rouge — déclenche un re-rendu React → <strong>crash 💥</strong></li>
          </ol>
          <p style={{ marginTop: '0.4rem', fontSize: '0.82rem' }}>
            Alternative : utilisez la <strong>vraie</strong> traduction Chrome (clic droit → "Traduire en anglais") puis cliquez les boutons rouges.
          </p>
        </div>
      </div>

      <h2 style={{ marginBottom: '0.75rem', color: 'var(--red)' }}>❌ Scénarios qui crashent</h2>

      <Scenario1 />
      <Scenario2 />
      <Scenario3 />
      <Scenario4 />
      <Scenario5 />
      <Scenario6 />

      <h2 style={{ marginTop: '2rem', marginBottom: '0.75rem', color: 'var(--green)' }}>✅ Corrections</h2>

      <ScenarioSafe />
      <ScenarioOptOut />

      <div className="card">
        <h3>Anatomie du Crash — Étape par étape</h3>
        <ol style={{ paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Avant traduction</strong> — React rend ce JSX :
            <pre style={{ marginTop: '0.3rem' }}>{`<p>
  #text "Bonjour"
  <strong>milieu</strong>
  #text "le monde"
</p>`}</pre>
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Chrome traduit</strong> — chaque nœud texte est enveloppé dans <code>&lt;font&gt;</code> :
            <pre style={{ marginTop: '0.3rem' }}>{`<p>
  <font><font>Hello</font></font>
  <strong><font><font>middle</font></font></strong>
  <font><font>world</font></font>
</p>`}</pre>
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>État React change</strong> — il tente d'insérer/retirer un nœud dont il croit savoir la position :
            <pre style={{ marginTop: '0.3rem' }}>{`parent.insertBefore(newNode, oldTextNodeRef)
// ❌ oldTextNodeRef n'est plus un enfant de parent`}</pre>
          </li>
          <li>
            <strong>Le navigateur lève</strong> :
            <pre style={{ marginTop: '0.3rem', color: 'var(--red)' }}>{`NotFoundError: Failed to execute 'insertBefore' on 'Node':
The node before which the new node is to be inserted is not a child of this node.`}</pre>
          </li>
        </ol>
      </div>

      <div className="card" style={{ background: 'rgba(124,106,247,0.06)' }}>
        <h3>Conseils de débogage en production</h3>
        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
          <li style={{ marginBottom: '0.4rem' }}>Confirmez que le bug n'apparaît qu'avec la traduction Chrome activée</li>
          <li style={{ marginBottom: '0.4rem' }}>Cherchez dans le DOM : <code>document.querySelectorAll('font[style*="vertical-align"]')</code></li>
          <li style={{ marginBottom: '0.4rem' }}>Grep pattern : <code>{`\\{[a-z]+\\s*\\?\\s*"`}</code> pour trouver les ternaires de chaîne</li>
          <li style={{ marginBottom: '0.4rem' }}>Wrap les composants critiques avec un <code>ErrorBoundary</code> qui log dans Sentry/Datadog</li>
          <li>Solution radicale : <code>{`<meta name="google" content="notranslate" />`}</code> dans index.html</li>
        </ul>
      </div>
    </div>
  )
}
