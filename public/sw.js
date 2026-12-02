// AETHER AI PWA service worker. Safe, minimal, offline-friendly.
// - No sensitive data cached (auth tokens, chat, API keys, private messages).
// - Static assets only; API requests bypass.
// - Cache-first for static assets; network-first for navigations.
const VERSION = 'aether-sw-v5';
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const STATIC_ASSETS = ['/favicon.svg', '/manifest.webmanifest', '/offline.html', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll(STATIC_ASSETS).catch(() => {});
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname === '/sw.js') return; // never cache the service worker itself
  if (url.origin !== self.location.origin) return; // never cache cross-origin (APIs)
  // never cache sensitive paths
  if (/\/api\//.test(url.pathname) || /functions\/v1/.test(url.pathname) || url.pathname.includes('.supabase.co')) return;
  // navigations: network-first
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(req, fresh.clone());
        return fresh;
      } catch { return (await caches.match(req)) || caches.match('/offline.html') || caches.match('/'); }
    })());
    return;
  }
  // static assets: cache-first
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) { const cache = await caches.open(RUNTIME_CACHE); cache.put(req, fresh.clone()); }
      return fresh;
    } catch { return new Response('', { status: 503 }); }
  })());
});
