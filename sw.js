const prefix = `taletree-${self.registration.scope}-`;
const cacheName = prefix + 'v3';
const coreFiles = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'stories.json',
  'app.js',
  'settings.js',
  'store.js',
  'i18n.js',
  'audio.js',
  'art.js',
  'practice.js',
  '192.png',
  '512.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(coreFiles)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names.filter(n => n.startsWith(prefix) && n !== cacheName).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Stale-While-Revalidate: instant offline loads + automatic background updates
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(cacheName).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkFetch = fetch(req)
        .then(res => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
