import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { PublicClientApplication, EventType } from '@azure/msal-browser'
import { MsalProvider } from '@azure/msal-react'
import { AppInsightsContext } from '@microsoft/applicationinsights-react-js'
import { AppInsightsErrorBoundary } from '@microsoft/applicationinsights-react-js'
import App from './App.jsx'
import { msalConfig } from './auth/msalConfig'
import { reactPlugin, loadAppInsights } from './monitoring/appInsights'
import './index.css'

// --- MSAL ---
const msalInstance = new PublicClientApplication(msalConfig)

// Register health-check service worker so /api/health responds with JSON
// even though this is a pure static React app (no backend).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/health-sw.js')
      .then((reg) => console.log('[health-sw] registered, scope:', reg.scope))
      .catch((err) => console.error('[health-sw] registration failed:', err))
  })
}

// MSAL must initialize before rendering (handles the redirect response).
msalInstance.initialize().then(() => {
  // Set the active account after a successful login redirect.
  const accounts = msalInstance.getAllAccounts()
  if (accounts.length > 0) msalInstance.setActiveAccount(accounts[0])

  msalInstance.addEventCallback((event) => {
    if (event.eventType === EventType.LOGIN_SUCCESS && event.payload?.account) {
      msalInstance.setActiveAccount(event.payload.account)
    }
  })

  loadAppInsights()

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <AppInsightsContext.Provider value={reactPlugin}>
        <AppInsightsErrorBoundary
          onError={() => <div className="page">Une erreur est survenue.</div>}
          appInsights={reactPlugin}
        >
          <MsalProvider instance={msalInstance}>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </MsalProvider>
        </AppInsightsErrorBoundary>
      </AppInsightsContext.Provider>
    </StrictMode>,
  )
})
