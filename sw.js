```javascript
// Service Worker untuk Aiko Workspace (Offline Cache & PWA)
const CACHE_NAME = 'aiko-workspace-cache-v1';

// Daftar aset lokal utama yang ingin di-cache saat instalasi
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// Tahap Install: simpan aset inti ke Cache Storage
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {});
    }).then(() => self.skipWaiting())
  );
});

// Tahap Activate: hapus cache versi lama jika ada pembaruan
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Strategi Fetch: Cache-first untuk aset lokal/statis, fallback ke jaringan & simpan ke cache
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Hanya tangani request GET
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Jangan intersep panggilan API eksternal (seperti Gemini API)
  if (url.hostname.includes('generativelanguage.googleapis.com')) {
    return;
  }

  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(req)
        .then((networkResponse) => {
          // Simpan salinan respons yang valid ke cache
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            (url.origin === self.location.origin ||
              url.hostname.includes('cdn.tailwindcss.com') ||
              url.hostname.includes('fonts.googleapis.com') ||
              url.hostname.includes('fonts.gstatic.com'))
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, responseClone).catch(() => {});
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Jika offline total dan halaman diminta, kembalikan index.html dari cache
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        });
    })
  );
});
```
