const CACHE = 'dtp-20261229-lav47';
const CORE = [
  './',
  './index.html',
  './dream-tea-party.css?v=20261229-lav47',
  './dream-tea-party-royal-ui.css?v=20261229-lav47',
  './dream-tea-party-pages-polish.css?v=20261229-lav47',
  './dream-tea-party-global-refinement.css?v=20261229-lav47',
  './dream-tea-party-royal-hub.css?v=20261229-lav47',
  './dream-tea-party-spec.css?v=20261229-lav47',
  './assets/ui/moon/orb-red.webp?v=11',
  './assets/ui/moon/orb-blue.webp?v=11',
  './assets/ui/moon/orb-gold.webp?v=11',
  './assets/ui/moon/orb-purple.webp?v=11',
  './assets/ui/moon/orb-dark.webp?v=11',
  './assets/ui/moon/orb-heart.webp?v=11',
  './assets/ui/moon/orb-poison.webp?v=11',
  './assets/ui/moon/orb-red-enh.webp?v=11',
  './assets/ui/moon/orb-blue-enh.webp?v=11',
  './assets/ui/moon/orb-gold-enh.webp?v=11',
  './assets/ui/moon/orb-purple-enh.webp?v=11',
  './assets/ui/moon/orb-dark-enh.webp?v=11',
  './assets/ui/moon/orb-heart-enh.webp?v=11',
  './assets/ui/moon/orb-burn.webp?v=11',
  './assets/ui/moon/orb-lock.webp?v=11',
  './assets/ui/moon/bar-hp-green.webp?v=11',
  './assets/ui/moon/bar-hp-green-mid.webp?v=11',
  './assets/ui/moon/bar-hp-yellow-mid.webp?v=11',
  './assets/ui/moon/bar-hp-red-mid.webp?v=11',
  './assets/ui/moon/ecard.webp?v=11',
  './assets/ui/moon/ecard-on.webp?v=11',
  './assets/ui/moon/ecard-boss.webp?v=11',
  './assets/ui/moon/ecard-elite.webp?v=11',
  './assets/ui/moon/hpframe.webp?v=16',
  './assets/ui/moon/hpframe-low.webp?v=11',
  './assets/ui/moon/el-blue.webp?v=14',
  './assets/ui/moon/el-dark.webp?v=14',
  './assets/ui/moon/el-gold.webp?v=14',
  './assets/ui/moon/el-heart.webp?v=14',
  './assets/ui/moon/el-poison.webp?v=14',
  './assets/ui/moon/el-purple.webp?v=14',
  './assets/ui/moon/el-red.webp?v=14',
  './assets/ui/moon/nav-battle-on.webp?v=21',
  './assets/ui/moon/nav-battle.webp?v=21',
  './assets/ui/moon/nav-dex-on.webp?v=21',
  './assets/ui/moon/nav-dex.webp?v=21',
  './assets/ui/moon/nav-quest-on.webp?v=21',
  './assets/ui/moon/nav-quest.webp?v=21',
  './assets/ui/moon/nav-summon-on.webp?v=21',
  './assets/ui/moon/nav-summon.webp?v=21',
  './assets/ui/moon/nav-team-on.webp?v=21',
  './assets/ui/moon/nav-team.webp?v=21',
  './assets/ui/moon/result-frame.webp?v=14',
  './assets/ui/moon/title-bar.webp?v=14',
  './assets/ui/moon/arrow-l-down.webp?v=16',
  './assets/ui/moon/arrow-l.webp?v=16',
  './assets/ui/moon/arrow-r-down.webp?v=16',
  './assets/ui/moon/arrow-r.webp?v=16',
  './assets/ui/moon/bt-info.webp?v=14',
  './assets/ui/moon/bt-quit.webp?v=14',
  './assets/ui/moon/bt-speed-on.webp?v=14',
  './assets/ui/moon/bt-speed.webp?v=14',
  './assets/ui/moon/header.webp?v=16',
  './assets/ui/moon/hero-ring.webp?v=16',
  './assets/ui/moon/ic-coin.webp?v=16',
  './assets/ui/moon/ic-gear.webp?v=16',
  './assets/ui/moon/ic-gem.webp?v=16',
  './assets/ui/moon/ic-globe.webp?v=16',
  './assets/ui/moon/ic-music.webp?v=16',
  './assets/ui/moon/lily-line.webp?v=16',
  './assets/ui/moon/logo.webp?v=14',
  './assets/ui/moon/lose.webp?v=16',
  './assets/ui/moon/navbar.webp?v=14',
  './assets/ui/moon/qt-ach-on.webp?v=14',
  './assets/ui/moon/qt-ach.webp?v=14',
  './assets/ui/moon/qt-daily-on.webp?v=14',
  './assets/ui/moon/qt-daily.webp?v=14',
  './assets/ui/moon/qt-login-on.webp?v=14',
  './assets/ui/moon/qt-login.webp?v=14',
  './assets/ui/moon/qt-shop-on.webp?v=14',
  './assets/ui/moon/qt-shop.webp?v=14',
  './assets/ui/moon/rb-close.webp?v=16',
  './assets/ui/moon/rb-help.webp?v=16',
  './assets/ui/moon/rb-info.webp?v=16',
  './assets/ui/moon/rb-lock.webp?v=16',
  './assets/ui/moon/res-coin.webp?v=16',
  './assets/ui/moon/res-gem.webp?v=16',
  './assets/ui/moon/side-events.webp?v=16',
  './assets/ui/moon/side-gear.webp?v=16',
  './assets/ui/moon/side-tower.webp?v=16',
  './assets/ui/moon/stamp.webp?v=14',
  './assets/ui/moon/tag-max.webp?v=14',
  './assets/ui/moon/tag-new.webp?v=14',
  './assets/ui/moon/tag-up.webp?v=14',
  './assets/ui/moon/win.webp?v=16',
  './assets/ui/spec/tag-lim.webp?v=15',
  './assets/ui/spec/tag-new-word.webp?v=16',
  './assets/ui/spec/tag-team.webp?v=16',
  './assets/ui/spec/tag-worn.webp?v=14',
  './assets/ui/spec/bar-gem.webp?v=14',
  './assets/ui/spec/box-done.webp?v=14',
  './assets/ui/spec/box.webp?v=14',
  './assets/ui/spec/btn-down.webp?v=20',
  './assets/ui/spec/btn-on.webp?v=20',
  './assets/ui/spec/btn.webp?v=20',
  './assets/ui/spec/crown.webp?v=16',
  './assets/ui/spec/div-line.webp?v=14',
  './assets/ui/spec/div-rose.webp?v=16',
  './assets/ui/spec/div-scroll.webp?v=14',
  './assets/ui/spec/laurel-done.webp?v=14',
  './assets/ui/spec/laurel.webp?v=14',
  './assets/ui/spec/panel-glow.webp?v=14',
  './assets/ui/spec/panel.webp?v=16',
  './assets/ui/spec/rar-R.webp?v=14',
  './assets/ui/spec/rar-SR.webp?v=14',
  './assets/ui/spec/rar-UR.webp?v=14',
  './assets/ui/btn/capsule-on.webp?v=12',
  './assets/ui/btn/rose.webp?v=12',
  './assets/ui/btn/capsule.webp?v=12',
  './assets/ui/btn/chip-on.webp?v=12',
  './assets/ui/btn/chip.webp?v=12',
  './assets/ui/btn/large-on.webp?v=12',
  './assets/ui/btn/large.webp?v=12',
  './assets/ui/btn/main-on.webp?v=12',
  './assets/ui/btn/main.webp?v=12',
  './assets/ui/btn/tab-on.webp?v=12',
  './assets/ui/btn/tab.webp?v=12',
  './assets/ui/royal/banner.webp?v=12',
  './assets/ui/royal/tab-daily.webp?v=12',
  './assets/ui/royal/tab-daily-on.webp?v=12',
  './assets/ui/royal/tab-login.webp?v=12',
  './assets/ui/royal/tab-login-on.webp?v=12',
  './assets/ui/royal/tab-ach.webp?v=12',
  './assets/ui/royal/tab-ach-on.webp?v=12',
  './assets/ui/royal/tab-shop.webp?v=12',
  './assets/ui/royal/tab-shop-on.webp?v=12',
  './assets/ui/royal/laurel.webp?v=12',
  './assets/ui/royal/laurel-check.webp?v=12',
  './assets/ui/royal/pill.webp?v=12',
  './assets/ui/royal/pill-on.webp?v=12',
  './assets/ui/royal/coin.webp?v=12',
  './assets/ui/royal/pin.webp?v=12',
  './assets/ui/royal/hourglass.webp?v=12',
  './assets/ui/royal/potion.webp?v=12',
  './assets/ui/royal/ic-music.webp?v=12',
  './assets/ui/royal/ic-gear.webp?v=12',
  './assets/ui/royal/ic-globe.webp?v=12',
  './assets/ui/royal/ic-friends.webp?v=12',
  './assets/ui/royal/ic-gem.webp?v=12',
  './assets/ui/royal/ic-coin.webp?v=12',
  './assets/ui/royal/rar-ur.webp?v=12',
  './assets/ui/royal/rar-sr.webp?v=12',
  './assets/ui/royal/rar-r.webp?v=12',
  './equipment-v2-draft.js?v=20261229-lav47',
  './fight-stage-picker.js?v=20261224-rhythm1',
  './feedback-effects.js?v=20261219-architecture1',
  './renderer-stage.js?v=20261219-renderer-shell1',
  './assets/dtp-lace-curtain.svg',
  './assets/dtp-moon-header.svg',
  './assets/dtp-court-frame.svg',
  './assets/dtp-button-frame.svg',
  './assets/dtp-content-frame.svg',
  './assets/dtp-nav-ornament.svg',
  './img/ui/gothic-castle-bg.svg',
  './img/ui/dream-garden-bg.svg',
  './equipment-v2-ui.js?v=20261229-lav47',
  './equipment-dungeon.js?v=20261229-lav47',
  './equipment-art.js?v=20261229-lav47',
  './monsters.js?v=20261229-lav47',
  './elements.js?v=20261229-lav47',
  './styles.js?v=20261229-lav47',
  './ur-mechanics.js?v=20261229-lav47',
  './team-presets.js?v=20261229-lav47',
  './weekly-boss.js?v=20261229-lav47',
  './starter-guide.js?v=20261229-lav47',
  './first-battle.js?v=20261229-lav47',
  './mailbox.js?v=20261229-lav47',
  './rhythm-host.js?v=20261229-lav47',
  './rhythm/index.html?v=20261229-lav47',
  './rhythm/game.js?v=20261229-lav47',
  './rhythm/songs.json?v=20261229-lav47',
  './credits.js?v=20261229-lav47',
  './i18n-extra.js?v=20261229-lav47',
  './assets/ui/moon/side-events.webp?v=17',
  './assets/ui/moon/side-gear.webp?v=17',
  './assets/ui/moon/side-tower.webp?v=17',
  './assets/ui/home/events.webp',
  './assets/ui/home/gear.webp',
  './assets/ui/home/tower.webp',
  './assets/ui/nav/battle.webp?v=12',
  './assets/ui/nav/team.webp?v=12',
  './assets/ui/nav/summon.webp?v=12',
  './assets/ui/nav/dex.webp?v=12',
  './assets/ui/nav/quest.webp?v=12',
  './assets/equipment/slots/head.webp',
  './assets/equipment/slots/necklace.webp',
  './assets/equipment/slots/clothing.webp',
  './assets/equipment/slots/ring.webp',
  './assets/equipment/slots/earrings.webp',
  './assets/equipment/slots/relic.webp',
  './manifest.webmanifest',
  './img/icon/apple180.6228270e.png',
  './img/icon/icon192.acf8dace.png',
  './img/icon/icon512.2122ce68.png',
  './img/icon/mask512.888c01a5.png'
];
/* 2026-12-22:圖片會破圖(每張圖每次都重抓、失敗就沒有備份)→
 *  - 帶 ?v= 的圖片:快取裡有就直接用,不再問網路;版本號變了才下載
 *  - 其他檔案:照舊先問網路;失敗 / 429 / 5xx 會再試兩次,再不行用快取
 *  - 更新時沒變的圖片從舊快取搬過來,不用全部重抓 */
const isImg = u => /\.(webp|png|jpe?g|gif|svg)$/i.test(u.pathname);
const isPinned = u => isImg(u) && u.searchParams.has('v');
const wait = ms => new Promise(r => setTimeout(r, ms));
async function fetchRetry(req, opt) {
  let last;
  for (let n = 0; n < 3; n++) {
    if (n) await wait(400 * n * n + Math.random() * 300);
    try {
      const res = await fetch(req, opt);
      if (res.ok || (res.status !== 429 && res.status < 500)) return res;
      last = res;
    } catch (err) { last = err; }
  }
  if (last instanceof Response) return last;
  throw last;
}
async function precache() {
  const cache = await caches.open(CACHE), queue = CORE.slice();
  const one = async () => {
    for (let ref; (ref = queue.shift());) {
      const url = new URL(ref, self.location.href);
      const old = isPinned(url) && await caches.match(url.href);
      if (old) { await cache.put(url.href, old); continue; }
      const res = await fetchRetry(url.href, { cache: 'no-cache' });
      if (!res.ok) throw new Error('precache ' + res.status + ' ' + ref);
      await cache.put(url.href, res);
    }
  };
  await Promise.all(Array.from({ length: 6 }, one));
}
self.addEventListener('install', e => {
  // Install the new worker only when every required app-shell asset is cached.
  e.waitUntil(precache().then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('dtp-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
async function respond(r, u) {
  if (isPinned(u)) { const hit = await caches.match(u.href); if (hit) return hit; }
  let res = null;
  try { res = await fetchRetry(r, { cache: isImg(u) ? 'no-cache' : 'no-store' }); } catch (err) { /* offline: use the cache below */ }
  if (res && res.ok) {
    if (res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); }
    return res;
  }
  if (!res || res.status === 429 || res.status >= 500) {
    const hit = await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./index.html'));
    if (hit) return hit;
  }
  return res || Response.error();
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  // Character music and video are large; do not silently fill the offline cache.
  const path = u.pathname.toLowerCase();
  const largeMedia = ['.mp3','.m4a','.ogg','.wav','.mp4','.webm'].some(ext => path.endsWith(ext));
  if (r.destination === 'audio' || path.includes('/audio/') || largeMedia) return;
  e.respondWith(respond(r, u));
});
