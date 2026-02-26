/* ☠ HVL PIRATES — Service Worker v1.0 ☠ */
const CACHE = 'hvl-pirates-v1';
const ASSETS = [
  './index.html',
  './manifest.json',
  './offline.html',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

/* ── INSTALL: cache semua aset utama ── */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

/* ── ACTIVATE: hapus cache lama ── */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* ── FETCH: Cache-first, fallback network, fallback offline ── */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith('http')) return;

  const url = new URL(e.request.url);

  /* Google Fonts → stale-while-revalidate */
  if (url.hostname.includes('fonts.g')) {
    e.respondWith(
      caches.open(CACHE + '-fonts').then(c =>
        c.match(e.request).then(cached => {
          const fresh = fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }).catch(() => null);
          return cached || fresh;
        })
      )
    );
    return;
  }

  /* App shell → cache first */
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(r => {
        if (r && r.status === 200) {
          caches.open(CACHE).then(c => c.put(e.request, r.clone()));
        }
        return r;
      }).catch(() =>
        e.request.mode === 'navigate' ? caches.match('./offline.html') : new Response('', { status: 408 })
      );
    })
  );
});

/* ── MESSAGE: skip waiting on demand ── */
self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
