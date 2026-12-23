// Yalnız /yanla/ klasörünü yönetir: sayfa önce internetten, diğer dosyalar önce hafızadan
const AD = 'yanla-8891bcaa-18fb371e', DOSYA = ["./", "three.min.js", "peerjs.min.js", "oyun.js?v=8891bcaa", "gonen.js?v=18fb371e", "sesler.js?v=6138ba60", "simge-192.png", "font/overpass-latin-600-normal.woff2", "font/overpass-latin-800-italic.woff2", "font/overpass-latin-800-normal.woff2", "font/overpass-latin-900-italic.woff2", "font/overpass-latin-900-normal.woff2", "font/overpass-latin-ext-600-normal.woff2", "font/overpass-latin-ext-800-italic.woff2", "font/overpass-latin-ext-800-normal.woff2", "font/overpass-latin-ext-900-italic.woff2", "font/overpass-latin-ext-900-normal.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('yanla-') && x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(AD).then(c => c.put('./', k)); } return r; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
