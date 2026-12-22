// Network first, so updates arrive at once; the last good copy when offline.
const C = 'tassel-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'app/style.css', 'app/main.js', 'app/stage.js', 'app/worker.js', 'app/fields.js', 'app/format.js', 'app/words.js', 'app/dom.js', 'app/icon.svg', 'data/examples.js', 'engine/random.js', 'engine/simulate.js', 'engine/measure.js', 'engine/decide.js', 'calibration/result.json', 'fonts/commissioner.woff2']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tassel-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
