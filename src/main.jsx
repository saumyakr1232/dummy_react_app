import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
