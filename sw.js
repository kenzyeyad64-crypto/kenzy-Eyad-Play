/* Offline cache. Bump CACHE when you change any file so phones fetch the new version. */
const CACHE = 'kenzy-eyad-v3.1';
const FILES = [
 "./",
 "index.html",
 "css/fonts.css",
 "css/style.css",
 "fonts/aref-ruqaa-arabic-400-normal.woff2",
 "fonts/aref-ruqaa-arabic-700-normal.woff2",
 "fonts/aref-ruqaa-latin-400-normal.woff2",
 "fonts/aref-ruqaa-latin-700-normal.woff2",
 "fonts/cairo-arabic-500-normal.woff2",
 "fonts/cairo-arabic-700-normal.woff2",
 "fonts/cairo-arabic-900-normal.woff2",
 "fonts/cairo-latin-500-normal.woff2",
 "fonts/cairo-latin-700-normal.woff2",
 "fonts/cairo-latin-900-normal.woff2",
 "fonts/lalezar-arabic-400-normal.woff2",
 "fonts/lalezar-latin-400-normal.woff2",
 "icons/apple-touch-icon.png",
 "icons/favicon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "img/eyad_back.png",
 "img/eyad_face.jpg",
 "img/eyad_idle.png",
 "img/eyad_jump.png",
 "img/eyad_run1.png",
 "img/eyad_run2.png",
 "img/eyad_slide.png",
 "img/kenzy_back.png",
 "img/kenzy_face.jpg",
 "img/kenzy_idle.png",
 "img/kenzy_jump.png",
 "img/kenzy_run1.png",
 "img/kenzy_run2.png",
 "img/kenzy_slide.png",
 "img/sign1.jpg",
 "img/sign2.jpg",
 "img/sign3.jpg",
 "js/admin.js",
 "js/ads.js",
 "js/banter.js",
 "js/config.js",
 "js/core.js",
 "js/data.js",
 "js/fun.js",
 "js/game.js",
 "js/heroes.js",
 "js/i18n.js",
 "js/items.js",
 "js/music.js",
 "js/quests.js",
 "js/three.min.js",
 "js/ui.js",
 "js/world.js",
 "manifest.webmanifest"
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res && res.ok && new URL(e.request.url).origin === location.origin) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.match('index.html'))));
});
