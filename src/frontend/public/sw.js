// Service worker intentionally disabled — Rysem processes files locally,
// no offline caching needed. Unregisters itself to clean up any prior install.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});
