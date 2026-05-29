import { ApplicationInsights } from '@microsoft/applicationinsights-web'
import { ReactPlugin } from '@microsoft/applicationinsights-react-js'

const connectionString = import.meta.env.VITE_APPINSIGHTS_CONNECTION_STRING

// React plugin: route-change page views, component timing, error boundary.
export const reactPlugin = new ReactPlugin()

// If no connection string is configured, telemetry is disabled so the demo
// still runs fully offline.
export const telemetryEnabled = Boolean(connectionString)

export const appInsights = new ApplicationInsights({
  config: {
    connectionString: connectionString || undefined,
    disableTelemetry: !telemetryEnabled,
    extensions: [reactPlugin],
    enableAutoRouteTracking: true, // SPA route changes -> pageViews
    enableCorsCorrelation: true, // correlate fetch calls to the backend
    enableRequestHeaderTracking: true,
    enableResponseHeaderTracking: true,
    disableFetchTracking: false, // auto-track axios/fetch as dependencies
  },
})

export function loadAppInsights() {
  if (!telemetryEnabled) {
    console.info('[appInsights] disabled (no VITE_APPINSIGHTS_CONNECTION_STRING)')
    return
  }
  appInsights.loadAppInsights()
  appInsights.trackPageView()
}

// Attribute telemetry to the signed-in user (called after login).
export function setTelemetryUser(oid) {
  if (telemetryEnabled && oid) appInsights.setAuthenticatedUserContext(oid)
}

export function clearTelemetryUser() {
  if (telemetryEnabled) appInsights.clearAuthenticatedUserContext()
}

// Helpers used by pages/guards to emit custom analytics.
export function trackEvent(name, properties) {
  if (telemetryEnabled) appInsights.trackEvent({ name }, properties)
}

export function trackException(error, properties) {
  if (telemetryEnabled) {
    appInsights.trackException({
      exception: error instanceof Error ? error : new Error(String(error)),
      properties,
    })
  }
}
