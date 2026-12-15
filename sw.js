/* 夢境茶會 Service Worker(tools/bundle_site.js 產生,版本 6e62dd28a6)
 * 讓「加到主畫面」後可以離線開:檔名帶雜湊的圖片 / 音樂 = 先用快取;index.html = 先連網,沒網路才用快取。 */
const CACHE = 'dtp-6e62dd28a6';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './manifest.webmanifest'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dtp-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (/\.[0-9a-f]{8}\.(webp|png|mp3)$/.test(u.pathname)) {          // 內容不會變的檔案
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(hit => hit || caches.match('./index.html'))));
});
