import { useState } from 'react'
import { useAuthToken } from '../hooks/useAuthToken'
import { getGroupsFromAccount, hasGroupsOverage } from '../auth/roles'

// Decode a JWT payload client-side (display only — NOT verification).
function decodeJwt(token) {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json)
  } catch {
    return null
  }
}

function fmtTime(epoch) {
  if (!epoch) return '—'
  return new Date(epoch * 1000).toLocaleString()
}

function Claim({ name, value, note }) {
  return (
    <tr>
      <td style={{ verticalAlign: 'top', paddingRight: '1rem', whiteSpace: 'nowrap' }}>
        <code>{name}</code>
      </td>
      <td style={{ verticalAlign: 'top', paddingRight: '1rem', wordBreak: 'break-all' }}>
        {String(value ?? '—')}
      </td>
      <td style={{ verticalAlign: 'top', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        {note}
      </td>
    </tr>
  )
}

export default function TokenInspector() {
  const { account, roles, getToken } = useAuthToken()
  const [accessToken, setAccessToken] = useState(null)
  const [decodedAccess, setDecodedAccess] = useState(null)
  const [refreshNote, setRefreshNote] = useState(null)

  const idClaims = account?.idTokenClaims ?? {}
  const groups = getGroupsFromAccount(account)

  async function loadAccessToken() {
    const token = await getToken()
    setAccessToken(token)
    setDecodedAccess(decodeJwt(token))
  }

  async function forceSilentRefresh() {
    // acquireTokenSilent uses MSAL's cached refresh token under the hood.
    const token = await getToken()
    const decoded = decodeJwt(token)
    setAccessToken(token)
    setDecodedAccess(decoded)
    setRefreshNote(
      `Jeton renouvelé silencieusement. Nouvelle expiration : ${fmtTime(decoded?.exp)}`,
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="badge badge-yellow">Inspecteur de jetons</div>
        <h1>Comprendre les jetons</h1>
        <p>
          Cette page décode les jetons côté navigateur pour l'apprentissage. La vérification
          réelle (signature) est faite par l'API.
        </p>
      </div>

      {/* ID TOKEN */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>1. ID Token (qui êtes-vous ?)</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Émis par Entra ID, il prouve <em>l'identité</em>. Destiné à l'application (SPA),
          pas à l'API.
        </p>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.85rem' }}>
          <tbody>
            <Claim name="name" value={idClaims.name} note="Nom affiché" />
            <Claim name="preferred_username" value={idClaims.preferred_username} note="Email / UPN" />
            <Claim name="oid" value={idClaims.oid} note="ID objet unique de l'utilisateur" />
            <Claim name="tid" value={idClaims.tid} note="ID du tenant" />
            <Claim name="aud" value={idClaims.aud} note="Audience = client id de la SPA" />
            <Claim name="iss" value={idClaims.iss} note="Émetteur (autorité Entra)" />
            <Claim name="iat" value={fmtTime(idClaims.iat)} note="Émis le" />
            <Claim name="exp" value={fmtTime(idClaims.exp)} note="Expire le" />
          </tbody>
        </table>
      </div>

      {/* ROLES / GROUPS */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>2. Rôles & groupes (que pouvez-vous faire ?)</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          La revendication <code>groups</code> contient les GUID des groupes de sécurité
          Entra. L'app les mappe vers des rôles lisibles.
        </p>
        {hasGroupsOverage(account) ? (
          <div className="observe-box">
            <strong>Groups overage :</strong> trop de groupes pour le jeton — il faudrait
            interroger Microsoft Graph.
          </div>
        ) : (
          <table style={{ fontSize: '0.85rem' }}>
            <tbody>
              <Claim name="groups" value={groups.join(', ')} note="GUID bruts du jeton" />
              <Claim name="→ rôles" value={roles.join(', ') || 'aucun'} note="Mappés via .env" />
            </tbody>
          </table>
        )}
      </div>

      {/* ACCESS TOKEN */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>3. Access Token (laissez-passer pour l'API)</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Acquis via <code>acquireTokenSilent</code>, envoyé à l'API dans l'en-tête{' '}
          <code>Authorization: Bearer</code>. L'API vérifie sa signature (JWKS).
        </p>
        <button className="btn-primary" onClick={loadAccessToken}>
          Acquérir le jeton d'accès
        </button>
        {decodedAccess && (
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.85rem', marginTop: '1rem' }}>
            <tbody>
              <Claim name="aud" value={decodedAccess.aud} note="Audience = l'API" />
              <Claim name="scp" value={decodedAccess.scp} note="Scopes accordés" />
              <Claim name="roles/groups" value={(decodedAccess.groups || []).join(', ')} note="Pour l'autorisation côté API" />
              <Claim name="exp" value={fmtTime(decodedAccess.exp)} note="Expire le" />
            </tbody>
          </table>
        )}
        {accessToken && (
          <details style={{ marginTop: '1rem' }}>
            <summary style={{ cursor: 'pointer' }}>Jeton brut (encodé)</summary>
            <pre style={{ overflowX: 'auto', fontSize: '0.72rem', wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>
              {accessToken}
            </pre>
          </details>
        )}
      </div>

      {/* REFRESH TOKEN */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>4. Refresh Token (renouvellement silencieux)</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Dans une SPA navigateur, MSAL stocke le <em>refresh token</em> dans son cache
          (<code>localStorage</code>) et ne l'expose jamais au code applicatif. Quand
          l'access token expire, <code>acquireTokenSilent</code> l'utilise automatiquement
          pour en obtenir un nouveau — sans réafficher l'écran de connexion.
        </p>
        <button className="btn-secondary" onClick={forceSilentRefresh}>
          Forcer un renouvellement silencieux
        </button>
        {refreshNote && (
          <div className="observe-box" style={{ marginTop: '1rem' }}>{refreshNote}</div>
        )}
      </div>
    </div>
  )
}
