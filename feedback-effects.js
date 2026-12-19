/* 戰鬥小特效(純 CSS 動畫的粒子 / 光環):打擊、暴擊、回復、增益、護盾、施放。掛在單位卡片上,播完自動移除。 */
(function () {
  'use strict';
  const D = (globalThis.DC = globalThis.DC || {});
  const OK = () => !(D.Game && D.Game.s && D.Game.s.fxOff);
  let live = 0;
  function mk(host, cls, html, ms, color) {
    if (!host || !OK() || live > 24) return;       // 同時太多就省略,避免低階手機卡頓
    const e = document.createElement('div'); e.className = 'fx ' + cls; e.innerHTML = html; if (color) e.style.setProperty('--c', color);
    host.appendChild(e); live++; setTimeout(() => { e.remove(); live--; }, ms || 800);
  }
  const sparks = (n, ch, w) => Array.from({ length: n }, (_, i) => `<i style="--a:${Math.round(i * 360 / n + (i % 2 ? 11 : 0))}deg;--x:${Math.round((i - (n - 1) / 2) * (w || 9))}px;--d:${(i % 3) * 40}ms">${ch || ''}</i>`).join('');
  D.FX = {
    hit(host, color, big) { mk(host, 'hit' + (big ? ' big' : ''), `<b class="rg"></b>${sparks(big ? 10 : 6)}${big ? '<u class="sl"></u><u class="sl s2"></u>' : ''}`, 700, color); },
    heal(host) { mk(host, 'heal', sparks(6, '✚'), 950); },
    buff(host, color) { mk(host, 'buff', `<b class="rg"></b>${sparks(4, '▲', 12)}`, 950, color); },
    shield(host) { mk(host, 'shd', '<b class="hx"></b>', 700); },
    aura(host, color) { mk(host, 'aura', '<b class="rg"></b><b class="rg r2"></b>', 850, color); },
    combo(host, tier) { mk(host, 'cmb t' + tier, sparks(8 + tier * 3), 800); }
  };
})();

/* 成長 / 獲得的畫面回饋:升級、全隊升級、突破。音效在 sfx.js(levelup / bt),這裡負責畫面。
 * 掛在 #layer 上,pointer-events 關掉,不擋操作;一次只留一個(連點升級時舊的直接換掉)。
 * 設定裡關掉「戰鬥特效」時只保留音效、不跑動畫。 */
(function () {
  'use strict';
  const D = (globalThis.DC = globalThis.DC || {});
  const OK = () => !(D.Game && D.Game.s && D.Game.s.fxOff);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let cur = null, flashEl = null;
  function pop(html, cls, ms) {
    const L = document.getElementById('layer'); if (!L) return null;
    if (cur) cur.remove();
    const e = document.createElement('div'); e.className = 'feel ' + cls; e.innerHTML = html; L.appendChild(e); cur = e;
    setTimeout(() => { if (e === cur) cur = null; e.remove(); }, ms); return e;
  }
  function flash(color, ms) {
    const L = document.getElementById('layer'); if (!L) return;
    if (flashEl) flashEl.remove();
    const e = flashEl = document.createElement('div'); e.className = 'feel-flash'; e.style.setProperty('--c', color || '#fff'); L.appendChild(e);
    setTimeout(() => { if (e === flashEl) flashEl = null; e.remove(); }, ms || 600);
  }
  const sparks = (n, rad) => `<div class="fl-sp">${Array.from({ length: n }, (_, i) => `<i style="--a:${Math.round(i * 360 / n + (i % 2 ? 9 : 0))}deg;--r:${(rad || 120) + (i % 3) * 26}px;--d:${(i % 4) * 0.05}s;--s:${12 + (i % 3) * 4}px">${i % 3 ? '✦' : '★'}</i>`).join('')}</div>`;
  const delta = (ic, v) => (v > 0 ? `<span>${ic} +${v}</span>` : '');
  /* 數字「彈一下」:讓畫面上剛變動的數字放大再縮回去 */
  function numpop(root, sel) { if (!OK() || !root) return; root.querySelectorAll(sel).forEach(el => { el.classList.remove('numpop'); void el.offsetWidth; el.classList.add('numpop'); }); }

  D.Feel = {
    /* o = { name, from, to, d: { hp, atk, def } } */
    levelUp(o) {
      if (D.sfx) D.sfx('levelup');
      if (!OK()) return;
      const d = o.d || {};
      pop(`<div class="fl-rays"></div>${sparks(12, 110)}<b class="fl-t">LEVEL UP!</b>
        <div class="fl-n">${esc(o.name)}　Lv.${o.from} ➜ <em>Lv.${o.to}</em></div>
        <div class="fl-d">${delta('❤', d.hp)}${delta('⚔', d.atk)}${delta('🛡', d.def)}</div>`, 'lv', 1500);
    },
    /* 全隊升級 n 級 */
    team(n) {
      if (D.sfx) D.sfx('levelup');
      if (!OK()) return;
      pop(`<div class="fl-rays"></div>${sparks(12, 110)}<b class="fl-t">LEVEL UP!</b><div class="fl-n">${D.L(`全隊升級,共升了 <em>${n}</em> 級`, `Team level up: <em>+${n}</em> levels`)}</div>`, 'lv', 1500);
    },
    /* o = { name, bt, from, cap } */
    breakthrough(o) {
      if (D.sfx) D.sfx('bt');
      if (!OK()) return;
      flash('#ffe9a0', 700);
      pop(`<div class="fl-rays big"></div><i class="fl-ring"></i><i class="fl-ring r2"></i>${sparks(18, 150)}<b class="fl-t bt">突破!</b>
        <div class="fl-n">${esc(o.name)}　${'◆'.repeat(o.bt)}${'◇'.repeat(Math.max(0, (D.CFG.btMax || 3) - o.bt))}</div>
        <div class="fl-d"><span>等級上限 ${o.from} ➜ ${o.cap}</span></div>`, 'bt', 2100);
    },
    numpop, flash
  };
})();
