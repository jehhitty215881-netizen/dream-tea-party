const CACHE = 'dtp-20261218-royal-reference1';
const CORE = ['./', './index.html', './dream-tea-party-ui-v3.css', './dream-tea-party-screenshot-ui.css', './dream-tea-party-layout-v8.css', './dream-tea-party-skin-only.css', './dream-tea-party-grand-rose-palace.css', './dream-tea-party-image-integrity.css', './dream-tea-party-team-roster.css', './dream-tea-party-palace-art-v2.css', './dream-tea-party-interaction-repair.css', './dream-tea-party-visual-system.css', './dream-tea-party-unified-gothic-ui.css', './dream-tea-party-royal-reference-ui.css'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('dtp-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  // Character music is large and should not silently fill the offline cache.
  const path = u.pathname.toLowerCase();
  const largeMedia = ['.mp3','.m4a','.ogg','.wav','.mp4','.webm'].some(ext => path.endsWith(ext));
  if (r.destination === 'audio' || path.includes('/audio/') || largeMedia) return;
  e.respondWith(
    fetch(r, {cache:'no-store'}).then(res => {
      if (res.ok && res.type === 'basic') {
        const cp = res.clone();
        caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(r, {ignoreSearch:true}).then(hit => {
      if (hit) return hit;
      return r.mode === 'navigate' ? caches.match('./index.html') : Response.error();
    }))
  );
});
