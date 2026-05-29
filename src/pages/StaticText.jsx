const sections = [
  {
    lang: 'fr',
    label: 'Français',
    flag: '🇫🇷',
    heading: 'Bienvenue sur notre site web',
    body: [
      "La traduction automatique de Chrome détecte la langue principale de la page et propose de la traduire dans votre langue préférée.",
      "Ce texte est entièrement statique — il est présent dans le DOM dès le premier rendu. C'est le cas de base que Chrome gère le mieux.",
      "Les mots comme 'bonjour', 'merci' et 'au revoir' sont des exemples simples de vocabulaire français courant.",
    ],
  },
  {
    lang: 'es',
    label: 'Español',
    flag: '🇪🇸',
    heading: 'Bienvenido a nuestra página web',
    body: [
      "La traducción automática de Chrome detecta el idioma principal de la página y ofrece traducirla a su idioma preferido.",
      "Este texto está completamente estático — está presente en el DOM desde el primer renderizado. Es el caso base que Chrome maneja mejor.",
      "Palabras como 'hola', 'gracias' y 'adiós' son ejemplos simples del vocabulario español común.",
    ],
  },
  {
    lang: 'de',
    label: 'Deutsch',
    flag: '🇩🇪',
    heading: 'Willkommen auf unserer Website',
    body: [
      "Chromes automatische Übersetzung erkennt die Hauptsprache der Seite und bietet an, sie in Ihre bevorzugte Sprache zu übersetzen.",
      "Dieser Text ist vollständig statisch — er ist im DOM ab dem ersten Rendering vorhanden. Dies ist der Grundfall, den Chrome am besten handhabt.",
      "Wörter wie 'Hallo', 'Danke' und 'Auf Wiedersehen' sind einfache Beispiele für gängigen deutschen Wortschatz.",
    ],
  },
  {
    lang: 'ja',
    label: '日本語',
    flag: '🇯🇵',
    heading: 'ウェブサイトへようこそ',
    body: [
      'Chromeの自動翻訳は、ページの主要言語を検出し、お好みの言語への翻訳を提案します。',
      'このテキストは完全に静的です。最初のレンダリングからDOMに存在します。これはChromeが最もうまく処理する基本ケースです。',
      '「こんにちは」「ありがとう」「さようなら」などの言葉は、日本語の一般的な語彙の簡単な例です。',
    ],
  },
]

export default function StaticText() {
  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-blue">Test 1 — Texte Statique</div>
        <h1>Texte Statique Multi-langues</h1>
        <p>Ce texte est hardcodé dans le JSX et présent dès le premier rendu du DOM. C'est le scénario <strong>idéal</strong> pour la traduction Chrome.</p>
        <div className="observe-box">
          <strong>À observer :</strong> Chrome détecte le français comme langue principale (via <code>&lt;html lang="fr"&gt;</code>)
          et propose de traduire. Après traduction, vérifiez que les 4 sections sont toutes traduites — même l'espagnol, l'allemand et le japonais.
        </div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {sections.map(s => (
          <div key={s.lang} className="card" lang={s.lang}>
            <h3>{s.flag} {s.label}</h3>
            <h2 style={{ fontSize: '1.1rem' }}>{s.heading}</h2>
            {s.body.map((p, i) => <p key={i} style={{ fontSize: '0.88rem' }}>{p}</p>)}
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Texte imbriqué avec éléments inline</h3>
        <p>
          Voici un paragraphe avec du texte <strong>en gras</strong>, du texte <em>en italique</em>,
          un lien <a href="#">cliquable</a>, et du <code>code inline</code>.
          Chrome traduit les nœuds texte mais préserve la structure des éléments inline.
        </p>
        <p>
          Un texte avec des <span style={{ color: 'var(--accent2)' }}>couleurs différentes</span> et
          des <mark style={{ background: 'rgba(245,200,66,0.3)', color: 'var(--heading)' }}>zones surlignées</mark> —
          les balises sont préservées, seul le texte est remplacé.
        </p>
      </div>

      <div className="card">
        <h3>Listes</h3>
        <p style={{ marginBottom: '0.75rem' }}>Les listes ordonnées et non ordonnées sont également traduites :</p>
        <ul style={{ paddingLeft: '1.2rem', marginBottom: '0.75rem' }}>
          <li>Premier élément de la liste non ordonnée</li>
          <li>Deuxième élément avec du <strong>texte en gras</strong></li>
          <li>Troisième élément avec un <em>texte en italique</em></li>
        </ul>
        <ol style={{ paddingLeft: '1.2rem' }}>
          <li>Étape numéro un</li>
          <li>Étape numéro deux</li>
          <li>Étape numéro trois</li>
        </ol>
      </div>
    </div>
  )
}
