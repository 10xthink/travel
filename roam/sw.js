// Opens Roam offline. Online, it uses the newest version; on a weak signal it
// waits 3 seconds, then opens the saved copy and updates it in the background.
const CACHE = 'roam-app';
const FILES = ['./', 'manifest.json', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const saved = caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }));
  const fresh = fetch(url.href, { cache: 'no-cache' }).then(async r => {
    if (r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  const slow = new Promise(done => setTimeout(done, 3000)).then(() => saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(() => saved.then(r => r || Response.error())));
});
