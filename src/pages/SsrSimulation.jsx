import { useState, Component } from 'react'

const frenchHtml = `<article>
  <h2>Article de Blog — HTML Pré-rendu</h2>
  <p>Ceci est du <strong>HTML statique</strong> injecté via <code>dangerouslySetInnerHTML</code>.
  Il se comporte comme du contenu SSR (Server-Side Rendered).</p>
  <p>Ce contenu est <em>immédiatement visible</em> dans le DOM sans que React ait besoin de s'hydrater.
  Chrome le traduit exactement comme il traduirait une page statique.</p>
  <ul>
    <li>Avantage : Chrome traduit tout le contenu présent</li>
    <li>Inconvénient : React ne contrôle plus ce sous-arbre du DOM</li>
    <li>Risque : mutations du DOM par React sur ce nœud peuvent crasher</li>
  </ul>
  <blockquote style="border-left: 3px solid #7c6af7; padding-left: 1rem; margin: 1rem 0; color: #9ca3af;">
    "La traduction automatique est une porte d'entrée vers d'autres cultures — mais elle peut aussi ouvrir des bugs inattendus."
  </blockquote>
</article>`

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(e) { return { error: e } }
  render() {
    if (this.state.error) {
      return (
        <div className="error-box">
          <strong>💥 Crash !</strong>
          <p style={{ fontSize: '0.82rem', marginTop: '0.5rem' }}>{this.state.error.message}</p>
          <button className="btn-danger" style={{ marginTop: '0.5rem' }} onClick={() => this.setState({ error: null })}>Réinitialiser</button>
        </div>
      )
    }
    return this.props.children
  }
}

function ReactRenderedArticle() {
  const [edition, setEdition] = useState(1)
  const editions = [
    { title: "Édition 1 — La Révolution Numérique", body: "L'intelligence artificielle transforme notre façon de travailler, de créer et de communiquer. Des algorithmes de plus en plus sophistiqués sont capables de comprendre le langage naturel, de générer des images et même de programmer." },
    { title: "Édition 2 — L'Avenir du Travail", body: "L'automatisation et l'IA redéfinissent les métiers du futur. Certains emplois disparaissent, d'autres émergent. La formation continue devient une nécessité absolue pour s'adapter à ce monde en mutation rapide." },
    { title: "Édition 3 — La Société Connectée", body: "Internet des objets, villes intelligentes, télémédecine — la connectivité ubiquitaire change nos modes de vie. La frontière entre monde physique et numérique s'estompe progressivement." },
  ]
  const current = editions[edition - 1]
  return (
    <div>
      <h2>{current.title}</h2>
      <p>{current.body}</p>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
        {editions.map((_, i) => (
          <button key={i} className={edition === i + 1 ? 'btn-primary' : 'btn-secondary'} style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }} onClick={() => setEdition(i + 1)}>
            Édition {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

function KeyResetDemo() {
  const [key, setKey] = useState(0)
  const [translated, setTranslated] = useState(false)
  return (
    <div>
      <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
        La prop <code>key</code> force React à démonter et remonter un composant — réinitialisant le DOM.
        Utile pour "effacer" les mutations de Chrome.
      </p>
      <div key={key} style={{ padding: '0.75rem', background: 'var(--surface2)', borderRadius: 8, marginBottom: '0.75rem' }}>
        <p>Ce contenu sera démontable via la prop key. Instance #{key}</p>
        <p>Texte français qui sera traduit par Chrome. Après traduction, cliquez "Réinitialiser".</p>
        {translated && <p style={{ color: 'var(--yellow)' }}>⚠ Le DOM a peut-être été muté par Chrome.</p>}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button className="btn-secondary" onClick={() => setTranslated(true)}>Simuler traduction</button>
        <button className="btn-primary" onClick={() => { setKey(k => k + 1); setTranslated(false) }}>
          Réinitialiser (key++)
        </button>
      </div>
    </div>
  )
}

export default function SsrSimulation() {
  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-purple">Test 9 — SSR vs CSR</div>
        <h1>HTML Pré-rendu vs Rendu React</h1>
        <p>
          Comment Chrome traite-t-il différemment le HTML statique injecté (<code>dangerouslySetInnerHTML</code>)
          versus le contenu géré par React ? Et comment utiliser la prop <code>key</code> pour récupérer d'un DOM muté ?
        </p>
        <div className="observe-box">
          <strong>Procédure :</strong> Traduisez, puis changez d'édition dans la section "Rendu React" — observez si React crashe.
          Utilisez la section "Clé de Réinitialisation" pour voir comment forcer un remontage.
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>HTML Statique via <code>dangerouslySetInnerHTML</code></h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            React injecte ce HTML directement dans le DOM sans le gérer via son arbre de composants.
            Chrome le traduit exactement comme du HTML statique.
          </p>
          <div dangerouslySetInnerHTML={{ __html: frenchHtml }} />
          <div className="observe-box" style={{ marginTop: '0.75rem' }}>
            <strong>Note :</strong> Chrome traduit parfaitement ce contenu. Mais React ne peut plus le modifier sans risque — toute mise à jour effacerait la traduction.
          </div>
        </div>

        <div className="card">
          <h3>Rendu React Normal (avec état)</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            Ce contenu est géré par React. Changer l'édition met à jour le DOM via React.
            Après traduction Chrome, cela peut créer des incohérences.
          </p>
          <ErrorBoundary>
            <ReactRenderedArticle />
          </ErrorBoundary>
          <div className="observe-box" style={{ marginTop: '0.75rem' }}>
            <strong>À observer :</strong> Traduisez → changez l'édition. Le nouveau texte apparaît en français (non traduit) mélangé au contenu traduit.
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Astuce : Prop <code>key</code> pour Réinitialiser le DOM</h3>
        <KeyResetDemo />
      </div>

      <div className="card">
        <h3>Comparaison : SSR vs CSR pour la Traduction</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--text-muted)' }}>Aspect</th>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--accent2)' }}>SSR / dangerouslySetInnerHTML</th>
              <th style={{ textAlign: 'left', padding: '0.4rem', color: 'var(--green)' }}>CSR (React render normal)</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Traduction initiale', '✅ Complète et fiable', '✅ Complète et fiable'],
              ['Après mise à jour', '⛔ React écrase la traduction', '⚠ React re-rend en langue source'],
              ['Bug de réconciliation', '✅ Pas de risque (React ne touche pas)', '❌ Risque si textes nus dans JSX'],
              ['Performance', '✅ Pas de JS pour le rendu', '⚠ Hydratation nécessaire'],
              ['Accessibilité', '✅ Contenu immédiatement visible', '⚠ Dépend de la vitesse JS'],
              ['SEO', '✅ Indexable sans JS', '⚠ Dépend du crawler'],
            ].map(([aspect, ssr, csr]) => (
              <tr key={aspect} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.4rem', fontWeight: 600, color: 'var(--heading)' }}>{aspect}</td>
                <td style={{ padding: '0.4rem' }}>{ssr}</td>
                <td style={{ padding: '0.4rem' }}>{csr}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ background: 'rgba(124,106,247,0.06)' }}>
        <h3>Stratégies pour les Apps React en Production</h3>
        <ol style={{ paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
          <li style={{ marginBottom: '0.4rem' }}>Enveloppez le texte conditionnel dans des <code>&lt;span&gt;</code> pour éviter le bug de réconciliation</li>
          <li style={{ marginBottom: '0.4rem' }}>Ajoutez <code>translate="no"</code> aux zones mises à jour fréquemment par React</li>
          <li style={{ marginBottom: '0.4rem' }}>Utilisez un <code>ErrorBoundary</code> sur les composants critiques</li>
          <li style={{ marginBottom: '0.4rem' }}>Considérez une solution d'internationalisation (i18n) propre plutôt que de dépendre de Chrome</li>
          <li>Pour les apps SSR/Next.js, le contenu pré-rendu est traduit plus fiablement</li>
        </ol>
      </div>
    </div>
  )
}
