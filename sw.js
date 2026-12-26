// Network first, so the page is always current; the last copy is only used without a connection.
const CACHE = 'my-comps-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // the origin is shared with other pages: only remove old caches of this one
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('my-comps-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? './' : e.request;
    try {
      const res = await fetch(e.request.url, {cache: 'no-cache', signal: AbortSignal.timeout(8000)});
      if (res.ok) await cache.put(key, res.clone());
      return res;
    } catch (err) {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
