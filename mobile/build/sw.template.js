/* ApoCorp HR service worker (generated at build time from build/sw.template.js).
 * Keeps the app itself (HTML, JS, CSS, icons) on the phone so it opens fast and works on weak factory Wi-Fi.
 * It NEVER stores HR data: requests to the HR API (/api/… or another site) always go straight to the network,
 * so payslip-level information is not left behind on shared phones.
 * It lives at __BASE__sw.js, so it only ever handles the HR app's own pages (__BASE__...) - never the ERP's. */
const BASE = '__BASE__';
const VERSION = '__VERSION__';
const CACHE = `apocorp-hr-${VERSION}`;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('apocorp-hr-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // HR API on another site: never touched
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/media/')) return;   // HR data: never cached
  if (!url.pathname.startsWith(BASE)) return;                // anything outside the HR app (the ERP) is not ours

  if (req.mode === 'navigate') {
    // Pages: fresh from the network, the saved copy only when offline.
    event.respondWith(fetch(req).catch(async () => (await caches.match(BASE + 'index.html')) || Response.error()));
    return;
  }
  if (url.pathname.startsWith(BASE + 'assets/')) {
    // File names change with every build, so a saved copy is always right.
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    })));
    return;
  }
  // Icons, manifest: saved copy at once, refreshed in the background.
  event.respondWith(caches.match(req).then((hit) => {
    const fresh = fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => hit || Response.error());
    return hit || fresh;
  }));
});
