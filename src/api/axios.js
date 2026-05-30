import axios from 'axios'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import { apiRequest } from '../auth/msalConfig'

// Interceptors run outside React, so the MSAL instance is registered once at
// app startup via setMsalInstance() (see the bootstrap effect in App.jsx).
let msalInstance = null
export function setMsalInstance(instance) {
  msalInstance = instance
}

function getAccount() {
  if (!msalInstance) return null
  return msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0] ?? null
}

// Acquire an access token for the API. Silent by default (served from MSAL's
// cache, transparently refreshed when near expiry). forceRefresh bypasses the
// cache and uses the refresh token to mint a new one. Falls back to an
// interactive popup only when MSAL reports that interaction is required.
async function acquireToken({ forceRefresh = false } = {}) {
  const account = getAccount()
  if (!account) return null
  try {
    const { accessToken } = await msalInstance.acquireTokenSilent({
      ...apiRequest,
      account,
      forceRefresh,
    })
    return accessToken
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) {
      const { accessToken } = await msalInstance.acquireTokenPopup({ ...apiRequest, account })
      return accessToken
    }
    throw error
  }
}

// A 401 is worth retrying only when the resource server signals a recoverable
// token expiry via RFC 6750 (`error="invalid_token"` + an "expired" hint).
// Audience/issuer/signature failures are also `invalid_token` but a refreshed
// token has the same audience/issuer, so retrying would just loop — those are
// surfaced immediately.
function isExpiredTokenChallenge(response) {
  const header = response?.headers?.['www-authenticate'] || ''
  return /error="invalid_token"/i.test(header) && /expired/i.test(header)
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
})

// Request interceptor: attach a fresh bearer token (skipped for public calls).
api.interceptors.request.use(async (config) => {
  if (config.skipAuth) return config
  const token = await acquireToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: single guarded retry on a recoverable 401.
// The `_retry` flag on the request config bounds it to exactly one attempt, so a
// token that is still rejected after a forced refresh surfaces the error instead
// of looping the user through re-authentication.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    const retryable =
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.skipAuth &&
      getAccount() &&
      isExpiredTokenChallenge(error.response)

    if (!retryable) return Promise.reject(error)

    original._retry = true
    try {
      const token = await acquireToken({ forceRefresh: true })
      if (!token) return Promise.reject(error)
      original.headers.Authorization = `Bearer ${token}`
      return api(original)
    } catch {
      // Refresh failed (e.g. interaction required and popup dismissed) — surface
      // the original 401 rather than the refresh error.
      return Promise.reject(error)
    }
  },
)

export default api
