// Service worker that intercepts /api/health requests and returns a JSON
// health response without ever hitting the network. Useful for uptime probes
// against a static React build.

self.addEventListener('install', (event) => {
  // Activate immediately on first install — don't wait for tabs to close.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Take control of any already-open clients (tabs) as soon as we activate.
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.pathname === '/api/health') {
    const healthData = JSON.stringify({
      status: 'healthy',
      app: 'react-app',
      timestamp: new Date().toISOString(),
    });

    event.respondWith(
      new Response(healthData, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  }
});
