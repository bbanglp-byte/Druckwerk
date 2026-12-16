// Druckwerk CAD – Offline-Speicher
// Seite (index.html) immer zuerst frisch aus dem Netz, nur offline aus dem Speicher.
const CACHE = 'druckwerk-cad-v10';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => fetch(new Request(f, { cache: 'reload' })).then((r) => (r.ok ? c.put(f, r) : null)).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const page = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (page) {
    // Netz zuerst (ohne Browser-Zwischenspeicher), nach 4 s oder offline: gespeicherte Version
    e.respondWith(new Promise((resolve) => {
      let done = false; const fallback = () => caches.match('./index.html').then((hit) => { if (!done && hit) { done = true; resolve(hit); } });
      const t = setTimeout(fallback, 4000);
      fetch(new Request(url.origin + url.pathname, { cache: 'no-store' })).then((r) => {
        clearTimeout(t); if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)); }
        if (!done) { done = true; resolve(r); }
      }).catch(() => { clearTimeout(t); caches.match('./index.html').then((hit) => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; })));
});
