import axios from 'axios'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import { apiRequest } from '../auth/msalConfig'

// Interceptors run outside React, so the MSAL instance is registered once at
// app startup via setMsalInstance() (see AuthBootstrap in App.jsx).
let msalInstance = null
export function setMsalInstance(instance) {
  msalInstance = instance
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
})

// Request interceptor: attach a fresh bearer token for the backend.
api.interceptors.request.use(async (config) => {
  if (config.skipAuth) return config
  if (!msalInstance) return config

  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) return config

  try {
    const result = await msalInstance.acquireTokenSilent({ ...apiRequest, account })
    config.headers.Authorization = `Bearer ${result.accessToken}`
  } catch (error) {
    // Silent acquisition needs user interaction (e.g. consent not yet granted).
    // Use a popup rather than a full-page redirect so we stay on the current
    // page and don't bounce the user back to the home redirect URI.
    if (error instanceof InteractionRequiredAuthError) {
      const result = await msalInstance.acquireTokenPopup({ ...apiRequest, account })
      config.headers.Authorization = `Bearer ${result.accessToken}`
    } else {
      throw error
    }
  }
  return config
})

// Response interceptor: just surface the error. We deliberately do NOT trigger
// a re-login redirect on 401 — a 401 usually means the token was rejected
// (e.g. audience mismatch), and redirecting would loop the user through login
// back to the home page. The page component shows the error detail instead.
api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error),
)

export default api
