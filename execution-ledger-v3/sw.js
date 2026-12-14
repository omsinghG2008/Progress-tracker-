// Offline support. Raise the version number when you add or rename files.
const CACHE = 'ledger-v3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'css/themes.css', 'css/app.css',
  ...['app', 'config', 'dates', 'store', 'rules', 'demo', 'charts', 'views', 'install'].map((n) => `js/${n}.js`),
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ledger-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first, cache when offline.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(fetch(request)
    .then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
      }
      return response;
    })
    .catch(() => caches.match(request, { ignoreSearch: true })));
});
