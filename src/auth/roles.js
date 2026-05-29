// Maps Entra security-group Object IDs (from the token's `groups` claim) to
// friendly role names used throughout the app.

export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
}

const ADMIN_GROUP_ID = import.meta.env.VITE_ADMIN_GROUP_ID
const USER_GROUP_ID = import.meta.env.VITE_USER_GROUP_ID

// Group id -> role.
const GROUP_TO_ROLE = {
  [ADMIN_GROUP_ID]: ROLES.ADMIN,
  [USER_GROUP_ID]: ROLES.USER,
}

// Read the raw group GUIDs out of the id token claims.
export function getGroupsFromAccount(account) {
  return account?.idTokenClaims?.groups ?? []
}

// "Groups overage": when a user belongs to too many groups, Entra omits the
// `groups` claim and instead sends `_claim_names` / `_claim_sources`, expecting
// the app to call Microsoft Graph. We surface this rather than silently failing.
export function hasGroupsOverage(account) {
  return Boolean(account?.idTokenClaims?._claim_names)
}

// Resolve the friendly roles for an account.
export function getRoles(account) {
  const groups = getGroupsFromAccount(account)
  return groups.map((g) => GROUP_TO_ROLE[g]).filter(Boolean)
}

export function hasRole(account, role) {
  return getRoles(account).includes(role)
}
