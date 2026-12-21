const CACHE = 'dtp-20261221-moon6';
const CORE = [
  './',
  './index.html',
  './dream-tea-party.css?v=20261221-moon6',
  './dream-tea-party-royal-ui.css?v=20261221-moon6',
  './dream-tea-party-pages-polish.css?v=20261221-moon6',
  './dream-tea-party-global-refinement.css?v=20261221-moon6',
  './dream-tea-party-royal-hub.css?v=20261221-moon6',
  './dream-tea-party-spec.css?v=20261221-moon6',
  './assets/ui/moon/el-blue.webp',
  './assets/ui/moon/el-dark.webp',
  './assets/ui/moon/el-gold.webp',
  './assets/ui/moon/el-heart.webp',
  './assets/ui/moon/el-poison.webp',
  './assets/ui/moon/el-purple.webp',
  './assets/ui/moon/el-red.webp',
  './assets/ui/moon/nav-battle-on.webp?v=1',
  './assets/ui/moon/nav-battle.webp?v=1',
  './assets/ui/moon/nav-dex-on.webp?v=1',
  './assets/ui/moon/nav-dex.webp?v=1',
  './assets/ui/moon/nav-quest-on.webp?v=1',
  './assets/ui/moon/nav-quest.webp?v=1',
  './assets/ui/moon/nav-summon-on.webp?v=1',
  './assets/ui/moon/nav-summon.webp?v=1',
  './assets/ui/moon/nav-team-on.webp?v=1',
  './assets/ui/moon/nav-team.webp?v=1',
  './assets/ui/moon/result-frame.webp',
  './assets/ui/moon/title-bar.webp',
  './assets/ui/moon/arrow-l-down.webp',
  './assets/ui/moon/arrow-l.webp',
  './assets/ui/moon/arrow-r-down.webp',
  './assets/ui/moon/arrow-r.webp',
  './assets/ui/moon/bt-info.webp',
  './assets/ui/moon/bt-quit.webp',
  './assets/ui/moon/bt-speed-on.webp',
  './assets/ui/moon/bt-speed.webp',
  './assets/ui/moon/header.webp',
  './assets/ui/moon/hero-ring.webp',
  './assets/ui/moon/ic-coin.webp',
  './assets/ui/moon/ic-gear.webp',
  './assets/ui/moon/ic-gem.webp',
  './assets/ui/moon/ic-globe.webp',
  './assets/ui/moon/ic-music.webp',
  './assets/ui/moon/lily-line.webp',
  './assets/ui/moon/logo.webp',
  './assets/ui/moon/lose.webp',
  './assets/ui/moon/navbar.webp',
  './assets/ui/moon/qt-ach-on.webp',
  './assets/ui/moon/qt-ach.webp',
  './assets/ui/moon/qt-daily-on.webp',
  './assets/ui/moon/qt-daily.webp',
  './assets/ui/moon/qt-login-on.webp',
  './assets/ui/moon/qt-login.webp',
  './assets/ui/moon/qt-shop-on.webp',
  './assets/ui/moon/qt-shop.webp',
  './assets/ui/moon/rb-close.webp',
  './assets/ui/moon/rb-help.webp',
  './assets/ui/moon/rb-info.webp',
  './assets/ui/moon/rb-lock.webp',
  './assets/ui/moon/res-coin.webp',
  './assets/ui/moon/res-gem.webp',
  './assets/ui/moon/side-events.webp',
  './assets/ui/moon/side-gear.webp',
  './assets/ui/moon/side-tower.webp',
  './assets/ui/moon/stamp.webp',
  './assets/ui/moon/tag-max.webp',
  './assets/ui/moon/tag-new.webp',
  './assets/ui/moon/tag-up.webp',
  './assets/ui/moon/win.webp',
  './assets/ui/spec/bar-gem.webp',
  './assets/ui/spec/box-done.webp',
  './assets/ui/spec/box.webp',
  './assets/ui/spec/btn-down.webp',
  './assets/ui/spec/btn-on.webp',
  './assets/ui/spec/btn.webp',
  './assets/ui/spec/crown.webp',
  './assets/ui/spec/div-line.webp',
  './assets/ui/spec/div-rose.webp',
  './assets/ui/spec/div-scroll.webp',
  './assets/ui/spec/laurel-done.webp',
  './assets/ui/spec/laurel.webp',
  './assets/ui/spec/panel-glow.webp',
  './assets/ui/spec/panel.webp',
  './assets/ui/spec/rar-R.webp',
  './assets/ui/spec/rar-SR.webp',
  './assets/ui/spec/rar-UR.webp',
  './assets/ui/btn/capsule-on.webp?v=2',
  './assets/ui/btn/rose.webp?v=2',
  './assets/ui/btn/capsule.webp?v=2',
  './assets/ui/btn/chip-on.webp?v=2',
  './assets/ui/btn/chip.webp?v=2',
  './assets/ui/btn/large-on.webp?v=2',
  './assets/ui/btn/large.webp?v=2',
  './assets/ui/btn/main-on.webp?v=2',
  './assets/ui/btn/main.webp?v=2',
  './assets/ui/btn/tab-on.webp?v=2',
  './assets/ui/btn/tab.webp?v=2',
  './assets/ui/royal/banner.webp?v=2',
  './assets/ui/royal/tab-daily.webp?v=2',
  './assets/ui/royal/tab-daily-on.webp?v=2',
  './assets/ui/royal/tab-login.webp?v=2',
  './assets/ui/royal/tab-login-on.webp?v=2',
  './assets/ui/royal/tab-ach.webp?v=2',
  './assets/ui/royal/tab-ach-on.webp?v=2',
  './assets/ui/royal/tab-shop.webp?v=2',
  './assets/ui/royal/tab-shop-on.webp?v=2',
  './assets/ui/royal/laurel.webp?v=2',
  './assets/ui/royal/laurel-check.webp?v=2',
  './assets/ui/royal/pill.webp?v=2',
  './assets/ui/royal/pill-on.webp?v=2',
  './assets/ui/royal/coin.webp?v=2',
  './assets/ui/royal/pin.webp?v=2',
  './assets/ui/royal/hourglass.webp?v=2',
  './assets/ui/royal/potion.webp?v=2',
  './assets/ui/royal/ic-music.webp?v=2',
  './assets/ui/royal/ic-gear.webp?v=2',
  './assets/ui/royal/ic-globe.webp?v=2',
  './assets/ui/royal/ic-friends.webp?v=2',
  './assets/ui/royal/ic-gem.webp?v=2',
  './assets/ui/royal/ic-coin.webp?v=2',
  './assets/ui/royal/rar-ur.webp?v=2',
  './assets/ui/royal/rar-sr.webp?v=2',
  './assets/ui/royal/rar-r.webp?v=2',
  './equipment-v2-draft.js?v=20261220-sub1',
  './fight-stage-picker.js?v=20261217-petalboy-center1',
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
  './equipment-v2-ui.js?v=20261221-moon6',
  './equipment-dungeon.js?v=20261221-moon6',
  './equipment-art.js?v=20261221-moon6',
  './monsters.js?v=20261221-moon6',
  './assets/ui/home/events.webp',
  './assets/ui/home/gear.webp',
  './assets/ui/home/tower.webp',
  './assets/ui/nav/battle.webp?v=2',
  './assets/ui/nav/team.webp?v=2',
  './assets/ui/nav/summon.webp?v=2',
  './assets/ui/nav/dex.webp?v=2',
  './assets/ui/nav/quest.webp?v=2',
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
self.addEventListener('install', e => {
  // Install the new worker only when every required app-shell asset is cached.
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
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
  // Character music and video are large; do not silently fill the offline cache.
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
