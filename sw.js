/* Offline + live updates for the one-file version. Change the number when you upload a new index.html. */
const CACHE = 'kenzy-eyad-single-v4.3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'favicon.png'];
const refresh = () => caches.open(CACHE).then(c => Promise.all(CORE.map(u => fetch(u, { cache: 'no-cache' }).then(r => { if (r && r.ok) return c.put(u, r); }).catch(() => {}))));
self.addEventListener('install', e => { e.waitUntil(refresh().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('periodicsync', e => { if (e.tag === 'kz-update') e.waitUntil(refresh()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.indexOf('published.json') > -1) return;
  const same = new URL(e.request.url).origin === location.origin;
  const net = fetch(e.request, same ? { cache: 'no-cache' } : undefined).then(r => { if (r && r.ok && same) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; });
  const old = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'));
  e.respondWith(Promise.race([net, new Promise((_, rej) => setTimeout(rej, 4000))]).catch(() => old().then(r => r || net)));
});
