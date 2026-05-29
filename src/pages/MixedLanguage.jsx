const sections = [
  {
    lang: 'fr',
    dir: 'ltr',
    flag: '🇫🇷',
    label: 'Français (principal)',
    color: 'var(--accent)',
    heading: 'Section en Français',
    text: [
      "Ceci est la section principale en français. Comme la page a l'attribut lang=\"fr\", Chrome considère cette langue comme la langue principale.",
      "La traduction proposée par Chrome sera basée sur cette langue dominante. Les autres sections seront également traduites, même si elles sont dans des langues différentes.",
      "Intégration européenne, droits de l'homme, culture francophone — voici des exemples de contenu en français.",
    ],
  },
  {
    lang: 'es',
    dir: 'ltr',
    flag: '🇪🇸',
    label: 'Español',
    color: 'var(--yellow)',
    heading: 'Sección en Español',
    text: [
      "Esta es la sección en español. Chrome detecta múltiples idiomas en la misma página y generalmente traduce todo según el idioma principal.",
      "La integración europea, los derechos humanos, la cultura hispanohablante — estos son ejemplos de contenido en español.",
    ],
  },
  {
    lang: 'ja',
    dir: 'ltr',
    flag: '🇯🇵',
    label: '日本語',
    color: 'var(--red)',
    heading: '日本語セクション',
    text: [
      'これは日本語のセクションです。Chromeは同じページ上の複数の言語を検出し、通常はメイン言語に基づいてすべてを翻訳します。',
      'ヨーロッパ統合、人権、日本文化 — これらは日本語コンテンツの例です。',
    ],
  },
  {
    lang: 'ar',
    dir: 'rtl',
    flag: '🇸🇦',
    label: 'العربية (RTL)',
    color: 'var(--green)',
    heading: 'القسم العربي',
    text: [
      'هذا هو القسم العربي. اللغة العربية تُكتب من اليمين إلى اليسار. يكتشف متصفح Chrome الاتجاه النصي تلقائيًا.',
      'الاندماج الأوروبي وحقوق الإنسان والثقافة العربية — هذه أمثلة على المحتوى العربي.',
    ],
  },
  {
    lang: 'zh',
    dir: 'ltr',
    flag: '🇨🇳',
    label: '中文',
    color: 'var(--orange)',
    heading: '中文部分',
    text: [
      '这是中文部分。Chrome会检测同一页面上的多种语言，通常根据主要语言进行翻译。',
      '欧洲一体化、人权、中华文化——这些是中文内容的示例。',
    ],
  },
  {
    lang: 'ru',
    dir: 'ltr',
    flag: '🇷🇺',
    label: 'Русский',
    color: 'var(--accent2)',
    heading: 'Раздел на русском',
    text: [
      'Это раздел на русском языке. Chrome обнаруживает несколько языков на одной странице и обычно переводит всё на основе основного языка.',
      'Европейская интеграция, права человека, русская культура — вот примеры контента на русском языке.',
    ],
  },
]

export default function MixedLanguage() {
  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-orange">Test 6 — Langues Mixtes</div>
        <h1>Contenu Multi-langues sur une Page</h1>
        <p>
          Cette page contient du contenu en 6 langues différentes : français, espagnol, japonais, arabe (RTL), chinois et russe.
          Chrome utilise <code>&lt;html lang="fr"&gt;</code> + une analyse du contenu pour déterminer la langue principale.
        </p>
        <div className="observe-box">
          <strong>À observer :</strong> Quelle langue Chrome choisit comme "source" ? Traduit-il toutes les sections ou seulement la langue principale ?
          L'arabe (RTL) est-il géré correctement après traduction ?
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {sections.map(s => (
          <div key={s.lang} className="card" lang={s.lang} dir={s.dir}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>{s.flag}</span>
              <div>
                <div style={{ fontWeight: 700, color: s.color, fontSize: '0.9rem' }}>{s.label}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>lang="{s.lang}" dir="{s.dir}"</div>
              </div>
            </div>
            <h3 style={{ fontSize: '1rem', borderBottom: `2px solid ${s.color}`, paddingBottom: '0.4rem', marginBottom: '0.75rem' }}>{s.heading}</h3>
            {s.text.map((p, i) => <p key={i} style={{ fontSize: '0.83rem' }}>{p}</p>)}
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Texte Mélangé dans un Seul Paragraphe</h3>
        <p style={{ lineHeight: 1.9 }}>
          Voici un paragraphe qui mélange plusieurs langues :{' '}
          <span lang="es">Buenos días</span> signifie "bonjour" en espagnol,{' '}
          <span lang="ja">こんにちは</span> en japonais,{' '}
          <span lang="de">Guten Morgen</span> en allemand, et{' '}
          <span lang="ar" dir="rtl" style={{ display: 'inline-block', padding: '0 4px' }}>صباح الخير</span> en arabe.
          Chrome traduit-il correctement ce mélange ?
        </p>
      </div>

      <div className="card">
        <h3>Langue Détectée vs Attribut <code>lang</code></h3>
        <p style={{ fontSize: '0.88rem' }}>Chrome utilise deux signaux pour détecter la langue :</p>
        <ol style={{ paddingLeft: '1.2rem', fontSize: '0.88rem', marginTop: '0.5rem' }}>
          <li style={{ marginBottom: '0.35rem' }}><strong>Attribut <code>lang</code> sur <code>&lt;html&gt;</code></strong> — signal le plus fort, déclaratif</li>
          <li style={{ marginBottom: '0.35rem' }}><strong>Analyse du contenu textuel</strong> — Chrome analyse les mots pour confirmer ou corriger la déclaration</li>
          <li><strong>En-tête HTTP <code>Content-Language</code></strong> — pour les pages servies par un serveur</li>
        </ol>
        <p style={{ fontSize: '0.88rem', marginTop: '0.75rem', color: 'var(--text-muted)' }}>
          Sur cette page, <code>lang="fr"</code> + contenu majoritairement français → Chrome propose "Traduire en anglais".
        </p>
      </div>
    </div>
  )
}
