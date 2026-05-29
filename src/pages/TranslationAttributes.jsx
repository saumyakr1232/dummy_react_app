export default function TranslationAttributes() {
  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-yellow">Test 5 — Attributs de Traduction</div>
        <h1>Mécanismes de Contrôle de la Traduction</h1>
        <p>
          Il existe plusieurs façons officielles d'empêcher Chrome de traduire une partie du contenu.
          Chaque méthode est démontrée ci-dessous avec son texte traduit vs non traduit.
        </p>
        <div className="observe-box">
          <strong>Procédure :</strong> Traduisez la page, puis vérifiez quelle colonne reste en français (non traduite).
        </div>
      </div>

      <div className="card">
        <h3>1. Attribut <code>translate="no"</code></h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
          L'attribut HTML standard pour désactiver la traduction sur un élément et ses descendants.
        </p>
        <div className="grid-2">
          <div style={{ padding: '1rem', background: 'var(--surface2)', borderRadius: 8 }}>
            <div className="tag tag-translates" style={{ marginBottom: '0.5rem' }}>Se traduit</div>
            <p>Ce texte devrait être traduit par Chrome. C'est du français normal sans attribut spécial.</p>
          </div>
          <div style={{ padding: '1rem', background: 'var(--surface2)', borderRadius: 8 }} translate="no">
            <div className="tag tag-no-translate" style={{ marginBottom: '0.5rem' }}>translate="no"</div>
            <p>Ce texte ne devrait PAS être traduit. Il a l'attribut translate="no" sur son conteneur.</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>2. Classe CSS <code>notranslate</code></h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
          Alternative historique supportée par Google Translate. Fonctionne aussi avec Chrome.
        </p>
        <div className="grid-2">
          <div style={{ padding: '1rem', background: 'var(--surface2)', borderRadius: 8 }}>
            <div className="tag tag-translates" style={{ marginBottom: '0.5rem' }}>Se traduit</div>
            <p>Ce texte devrait être traduit par Chrome. Pas de classe spéciale.</p>
          </div>
          <div className="notranslate" style={{ padding: '1rem', background: 'var(--surface2)', borderRadius: 8 }}>
            <div className="tag tag-no-translate" style={{ marginBottom: '0.5rem' }}>class="notranslate"</div>
            <p>Ce texte ne devrait PAS être traduit. Il a la classe CSS "notranslate".</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>3. Attribut <code>lang</code> sur un élément enfant</h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
          Spécifier <code>lang="en"</code> sur un élément imbriqué dans une page française indique à Chrome que cette section est déjà en anglais.
        </p>
        <div style={{ padding: '1rem', background: 'var(--surface2)', borderRadius: 8, marginBottom: '0.75rem' }}>
          <p>Ce paragraphe est en français et sera traduit normalement.</p>
          <p lang="en" style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--surface)', borderRadius: 6, borderLeft: '3px solid var(--accent2)' }}>
            <span className="tag tag-no-translate" style={{ marginBottom: '0.4rem', display: 'inline-block' }}>lang="en"</span><br />
            This paragraph has lang="en" — Chrome should recognize it's already in English and skip it.
          </p>
          <p style={{ marginTop: '0.75rem' }}>Ce paragraphe reprend le français et sera traduit à nouveau.</p>
        </div>
      </div>

      <div className="card">
        <h3>4. Éléments <code>&lt;code&gt;</code> et <code>&lt;pre&gt;</code></h3>
        <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
          Chrome ignore nativement les éléments de code pour préserver la syntaxe. Aucun attribut nécessaire.
        </p>
        <div className="grid-2">
          <div>
            <p style={{ marginBottom: '0.5rem' }}>Texte normal (traduit) :</p>
            <p>Voici du texte français ordinaire qui sera traduit par Chrome lors de la traduction automatique.</p>
          </div>
          <div>
            <p style={{ marginBottom: '0.5rem' }}>Bloc de code (ignoré) :</p>
            <pre>{`const message = "Bonjour le monde";
// Commentaire en français
function saluer(nom) {
  return \`Bonjour \${nom} !\`;
}`}</pre>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>5. Inline <code>translate="no"</code> sur spans spécifiques</h3>
        <p style={{ marginBottom: '0.75rem' }}>
          Utilisez <code translate="no">translate="no"</code> sur des éléments inline pour protéger des noms propres ou des termes techniques :
        </p>
        <p style={{ lineHeight: 2 }}>
          La société{' '}
          <span translate="no" style={{ background: 'rgba(242,108,108,0.1)', padding: '2px 6px', borderRadius: 4, color: 'var(--red)', fontWeight: 600 }}>
            Anthropic
          </span>
          {' '}a développé le modèle{' '}
          <span translate="no" style={{ background: 'rgba(242,108,108,0.1)', padding: '2px 6px', borderRadius: 4, color: 'var(--red)', fontWeight: 600 }}>
            Claude
          </span>
          {' '}qui est utilisé dans{' '}
          <span translate="no" style={{ background: 'rgba(242,108,108,0.1)', padding: '2px 6px', borderRadius: 4, color: 'var(--red)', fontWeight: 600 }}>
            Claude Code
          </span>.
          Le reste de cette phrase en français sera traduit normalement.
        </p>
        <div className="observe-box" style={{ marginTop: '0.75rem' }}>
          <strong>À observer :</strong> Après traduction, les mots en rouge restent inchangés. Le reste de la phrase est traduit.
        </div>
      </div>

      <div className="card">
        <h3>6. Éléments <code>&lt;script&gt;</code> et <code>&lt;style&gt;</code></h3>
        <p style={{ fontSize: '0.88rem' }}>
          Les balises <code>&lt;script&gt;</code> et <code>&lt;style&gt;</code> sont automatiquement ignorées par Chrome —
          le code JavaScript et le CSS ne sont jamais traduits, même si ils contiennent des chaînes en français.
        </p>
        <pre>{`/* Ce CSS ne sera jamais traduit */
.bouton-rouge { couleur: rouge; }

// Ce JS ne sera jamais traduit
const message = "Bonjour le monde";`}</pre>
      </div>
    </div>
  )
}
