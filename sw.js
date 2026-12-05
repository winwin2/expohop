// Offline support for the show floor (weak signal in the halls). Not used inside sandboxed previews.
const V = 'expohop-v1796437873';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'index.html', 'css/site.css', 'js/main.js', 'js/core.js', 'js/util.js', 'js/route.js', 'js/map2d.js', 'js/more.js', 'data/cars.json', 'icon.svg']))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const isImg = /\/img(-t)?\//.test(u.pathname);
  if (isImg || u.hostname.endsWith('jsdelivr.net') || u.hostname.endsWith('gstatic.com')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res; })));
  } else if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res; }).catch(() => caches.match(e.request)));
  }
});
