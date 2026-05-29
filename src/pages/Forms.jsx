import { useState } from 'react'

export default function Forms() {
  const [submitted, setSubmitted] = useState(null)
  const [values, setValues] = useState({
    prenom: '',
    pays: '',
    message: '',
    couleur: '',
  })

  const handleChange = e => setValues(v => ({ ...v, [e.target.name]: e.target.value }))

  const handleSubmit = e => {
    e.preventDefault()
    setSubmitted({ ...values })
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-purple">Test 4 — Formulaires</div>
        <h1>Éléments de Formulaire</h1>
        <p>Chrome traduit les <code>&lt;label&gt;</code> et les <code>&lt;option&gt;</code> de select. Les <code>placeholder</code> sont traduits aussi. Mais ce que React lit via <code>e.target.value</code> reste la valeur originale.</p>
        <div className="observe-box">
          <strong>Procédure :</strong> Traduisez la page → remplissez le formulaire → soumettez → observez les valeurs capturées par React State.
        </div>
      </div>

      <div className="grid-2">
        <form onSubmit={handleSubmit}>
          <div className="card">
            <h3>Formulaire d'inscription</h3>

            <div>
              <label htmlFor="prenom">Prénom (placeholder traduit ?)</label>
              <input
                id="prenom"
                name="prenom"
                placeholder="Entrez votre prénom"
                value={values.prenom}
                onChange={handleChange}
              />
            </div>

            <div>
              <label htmlFor="pays">Pays de résidence</label>
              <select id="pays" name="pays" value={values.pays} onChange={handleChange}>
                <option value="">-- Sélectionnez un pays --</option>
                <option value="fr">France</option>
                <option value="es">Espagne</option>
                <option value="de">Allemagne</option>
                <option value="jp">Japon</option>
                <option value="br">Brésil</option>
                <option value="cn">Chine</option>
              </select>
            </div>

            <div>
              <label htmlFor="couleur">Couleur préférée</label>
              <select id="couleur" name="couleur" value={values.couleur} onChange={handleChange}>
                <option value="">-- Choisissez une couleur --</option>
                <option value="rouge">Rouge</option>
                <option value="bleu">Bleu</option>
                <option value="vert">Vert</option>
                <option value="jaune">Jaune</option>
                <option value="violet">Violet</option>
              </select>
            </div>

            <div>
              <label htmlFor="message">Message (textarea)</label>
              <textarea
                id="message"
                name="message"
                placeholder="Écrivez votre message ici..."
                value={values.message}
                onChange={handleChange}
              />
            </div>

            <button type="submit" className="btn-primary">Envoyer le formulaire</button>
          </div>
        </form>

        <div>
          <div className="card">
            <h3>Valeurs capturées par React State</h3>
            {submitted ? (
              <>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  Ces valeurs sont lues via <code>e.target.value</code> — indépendamment de la traduction.
                </p>
                {Object.entries(submitted).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                    <code>{k}</code>
                    <strong style={{ color: v ? 'var(--green)' : 'var(--text-muted)' }}>{v || '(vide)'}</strong>
                  </div>
                ))}
                <div className="observe-box" style={{ marginTop: '0.75rem' }}>
                  <strong>Note :</strong> Les valeurs des <code>&lt;option&gt;</code> (attribut <code>value</code>) ne sont jamais traduites par Chrome — seul le texte visible change.
                </div>
              </>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Soumettez le formulaire pour voir les valeurs...</p>
            )}
          </div>

          <div className="card">
            <h3>Récapitulatif du comportement</h3>
            <table style={{ width: '100%', fontSize: '0.82rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ textAlign: 'left', padding: '0.3rem', color: 'var(--text-muted)' }}>Élément</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem', color: 'var(--text-muted)' }}>Chrome traduit</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['<label>', '✅ Texte visible'],
                  ['<input placeholder>', '✅ Attribut placeholder'],
                  ['<option> texte', '✅ Texte visible'],
                  ['<option> value', '❌ Jamais (attribut)'],
                  ['<textarea placeholder>', '✅ Attribut placeholder'],
                  ['<input> value tapée', '❌ Pas touché'],
                  ['<button> texte', '✅ Texte visible'],
                ].map(([el, result]) => (
                  <tr key={el} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.3rem' }}><code>{el}</code></td>
                    <td style={{ padding: '0.3rem' }}>{result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Champs avec attribut <code>type</code> spécifique</h3>
        <div className="grid-2">
          <div>
            <label>Email (pas de traduction de la valeur)</label>
            <input type="email" placeholder="votre@email.com" />
          </div>
          <div>
            <label>Numéro de téléphone</label>
            <input type="tel" placeholder="+33 6 12 34 56 78" />
          </div>
          <div>
            <label>Date de naissance</label>
            <input type="date" />
          </div>
          <div>
            <label>Recherche</label>
            <input type="search" placeholder="Rechercher quelque chose..." />
          </div>
        </div>
        <div className="observe-box">
          <strong>À observer :</strong> Les types spéciaux comme <code>date</code>, <code>email</code>, <code>number</code> ont des comportements natifs que Chrome respecte généralement.
        </div>
      </div>
    </div>
  )
}
