import { LogLevel } from '@azure/msal-browser'

const tenantId = import.meta.env.VITE_AZURE_TENANT_ID
const clientId = import.meta.env.VITE_AZURE_CLIENT_ID
const redirectUri = import.meta.env.VITE_AZURE_REDIRECT_URI || window.location.origin

// The scope the SPA requests for the FastAPI backend (delegated API scope).
export const apiScope = import.meta.env.VITE_API_SCOPE

// MSAL client configuration.
// authority points at the tenant; tokens are issued by the v2.0 endpoint.
export const msalConfig = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri,
    postLogoutRedirectUri: redirectUri,
  },
  cache: {
    // localStorage keeps the session (and MSAL's refresh token) across tabs/reloads.
    cacheLocation: 'localStorage',
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message) => {
        if (level === LogLevel.Error) console.error('[msal]', message)
      },
      logLevel: LogLevel.Warning,
    },
  },
}

// Scopes requested at login. openid/profile populate the id token; apiScope
// lets us silently acquire an access token for the backend afterwards.
export const loginRequest = {
  scopes: ['openid', 'profile', apiScope].filter(Boolean),
}

// Scopes used when acquiring the access token sent to the FastAPI backend.
export const apiRequest = {
  scopes: [apiScope].filter(Boolean),
}
