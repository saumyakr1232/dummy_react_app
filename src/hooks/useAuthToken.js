import { useCallback, useMemo } from 'react'
import { useMsal, useIsAuthenticated } from '@azure/msal-react'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import { apiRequest, loginRequest } from '../auth/msalConfig'
import { getRoles, hasRole } from '../auth/roles'
import { setTelemetryUser, clearTelemetryUser } from '../monitoring/appInsights'

// Central hook for everything auth-related: the signed-in account, roles,
// login/logout, and acquiring an access token for the backend.
//
// getToken() acquires the token silently using MSAL's cached refresh token.
// If silent acquisition fails (expired/revoked session, consent required), it
// falls back to an interactive redirect.
export function useAuthToken() {
  const { instance, accounts } = useMsal()
  const isAuthenticated = useIsAuthenticated()

  const account = accounts[0] ?? null
  const roles = useMemo(() => getRoles(account), [account])

  // forceRefresh: true bypasses MSAL's token cache and uses the refresh token
  // to fetch a brand-new access token from Entra (a real network call).
  const getToken = useCallback(async ({ forceRefresh = false } = {}) => {
    if (!account) throw new Error('Not signed in')
    try {
      const result = await instance.acquireTokenSilent({
        ...apiRequest,
        account,
        forceRefresh,
      })
      return result.accessToken
    } catch (error) {
      // Silent failed (e.g. refresh token expired) -> need user interaction.
      if (error instanceof InteractionRequiredAuthError) {
        await instance.acquireTokenRedirect({ ...apiRequest, account })
        return null // redirect navigates away; control won't return here
      }
      throw error
    }
  }, [instance, account])

  const login = useCallback(() => {
    instance.loginRedirect(loginRequest)
  }, [instance])

  const logout = useCallback(() => {
    clearTelemetryUser()
    instance.logoutRedirect()
  }, [instance])

  // Attribute App Insights telemetry to this user once we know who they are.
  if (account?.idTokenClaims?.oid) setTelemetryUser(account.idTokenClaims.oid)

  return {
    account,
    isAuthenticated,
    roles,
    hasRole: (role) => hasRole(account, role),
    getToken,
    login,
    logout,
  }
}
