const CACHE = 'mos-shell-v1';
const SHELL = ['./', './index.html', './icon-192.png', './icon-512.png'];
const CDN = ['https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js', 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js', 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL).catch(() => {});
    for (const u of CDN) {
      try { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } catch (err) {}
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const c = await caches.open(CACHE);
        c.put('./index.html', fresh.clone()).catch(() => {});
        return fresh;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }

  const sameOrigin = url.origin === self.location.origin;
  const cdn = url.hostname === 'www.gstatic.com';
  if (!sameOrigin && !cdn) return;

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: false });
    if (hit) return hit;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) c.put(req, fresh.clone()).catch(() => {});
      return fresh;
    } catch (err) {
      const loose = await c.match(req, { ignoreSearch: true });
      return loose || Response.error();
    }
  })());
});
