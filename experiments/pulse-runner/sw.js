// Offline support. Network first, so a new version always wins when online; the cache is the fallback.
const CACHE = 'pulse-runner-v13';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/sim.js', 'js/tutor.js', 'js/meta.js', 'js/screens.js', 'js/game.js',
  ...['player', 'player2', 'player3', 'player4', 'player5', 'player6', 'player7', 'player8', 'crystal', 'portal', 'ball', 'icon-192', 'icon-512'].map(n => 'assets/' + n + '.png'),
  ...['bg', 'bg2', 'bg3', 'bg4', 'bg5', 'bg6'].map(n => 'assets/' + n + '.jpg')];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(r => r.ok && c.put(f, r)).catch(() => {})))));   // one missing file must not block the rest
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('pulse-runner-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
