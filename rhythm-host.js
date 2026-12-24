/* 🎵 節奏舞台(2026-12-24)在主遊戲這一側:入口、背景音樂暫停、返回鍵、獎勵和最高分。
 * 遊玩畫面是獨立頁面 rhythm/index.html,用 iframe 開;關掉就整個移除,不佔記憶體,也不會影響戰鬥。
 * 獎勵:每天前 DAILY 場(打到一半以上的珠子才算一場)🪙 RW.gold + 💎 RW.gems,S 評價再 +RW.s,全接再 +RW.full。
 * 存檔:S.rh = { d: 日期, n: 今天領過幾場, best: { '歌-難度-長度': 最高分 } }。說明見 docs/rhythm.md */
(function () {
  'use strict';
  const D = globalThis.DC, UI = D && D.UI; if (!UI || !D.Game) return;
  const Gm = () => D.Game, L = (zh, en) => (D.L ? D.L(zh, en) : zh), DAILY = 3, RW = { gold: 500, gems: 10, s: 5, full: 5 };
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  let ov = null, frame = null;
  function rec() {
    const s = Gm().s, r = s.rh = obj(s.rh), d = D.Hub ? D.Hub.dayKey() : new Date().toDateString();
    r.best = obj(r.best); if (r.d !== d) { r.d = d; r.n = 0; } r.n = Math.max(0, r.n | 0); return r;
  }
  const win = () => { try { return frame && frame.contentWindow && frame.contentWindow.__rh; } catch (e) { return null; } };
  const hush = on => {   // 主遊戲的音樂先停,回來再接著播
    const B = D.BGM; if (!B) return; B.hold = on; if (!on) { B.play(); return; }
    B.all().forEach(a => { if (!a.paused) B.fade(a, 0, 300, () => { a.pause(); a.volume = B.st.vol; }); });
  };
  const R = D.Rhythm = {
    DAILY, RW,
    lang: () => D.lang, left: () => Math.max(0, DAILY - rec().n), best: k => rec().best[k] | 0,
    leftText: () => R.left() ? L(`今天還有 ${R.left()} 場有獎勵`, `${R.left()} rewarded ${R.left() === 1 ? 'play' : 'plays'} left today`) : L('今天的獎勵領完了', "Today's rewards claimed"),
    leader() { const c = D.charById[(Gm().s.team || [])[0]], a = c && D.art && D.art[c.id]; return a ? { name: c.name, art: a.cut || a.src } : null; },
    /* 一首打完:記最高分、發獎勵,回傳要顯示的文字 */
    settle(x) {
      const g = Gm(), r = rec(), sc = Math.max(0, Math.min(1e6, Math.round(+x.score) || 0));
      if (/^[a-z0-9]+-(easy|normal|hard|hell)-(short|full)$/.test(x.key) && sc > (r.best[x.key] | 0)) r.best[x.key] = sc;
      let t;
      if (!R.left()) t = R.leftText();
      else if (!(x.hit >= .5)) t = L('打到一半以上的珠子就有獎勵', 'Hit at least half of the orbs to earn rewards');
      else {
        const gems = RW.gems + (x.grade === 'S' ? RW.s : 0) + (x.full ? RW.full : 0); r.n++; g.s.gold += RW.gold; g.s.gems += gems;
        t = `🪙 +${RW.gold}　💎 +${gems}　` + L(`今天還剩 ${R.left()} 場`, `${R.left()} left today`);
      }
      g.save(); UI.updateRes(); return t;
    },
    isOpen: () => !!ov,
    open() {
      if (ov) return; UI.stack.slice().forEach(o => UI.close(o));
      const v = (/\?v=[^&]*/.exec((document.querySelector('script[src*="rhythm-host.js"]') || {}).src || '') || [''])[0];
      hush(true); document.documentElement.classList.add('rh-on');
      ov = UI.overlay(`<iframe class="rh-frame" src="rhythm/index.html${v}" title="${L('節奏舞台', 'Rhythm Stage')}" allow="autoplay"></iframe>`, 'rh-ov', () => { ov = frame = null; document.documentElement.classList.remove('rh-on'); hush(false); if (UI.refresh) UI.refresh(); });
      ov.dataset.lock = '1'; frame = ov.firstElementChild;
    },
    close() { if (!ov) return; const w = win(); try { if (w) w.stopAll(); } catch (e) { /* 已經關了 */ } UI.close(ov); }
  };
  const back0 = UI.handleBack;
  UI.handleBack = function (fromPop) {
    if (ov && UI.stack[UI.stack.length - 1] === ov) { const w = win(); if (!(w && w.back())) R.close(); return true; }
    return back0.call(UI, fromPop);
  };
  UI.ACT.rhythm = () => R.open();
  const chips0 = UI.homeChips;
  UI.homeChips = () => (chips0 ? chips0() : '') + `<button class="rh-btn" data-act="rhythm">♪ ${L('節奏舞台', 'Rhythm Stage')}${R.left() ? '<i class="dot"></i>' : ''}</button>`;
  const st = document.createElement('style');
  st.textContent = `
  html body #app #s-home .rh-btn{position:absolute!important;left:6px;bottom:4px;z-index:6;min-height:42px;padding:0 15px!important;border-radius:21px!important;border:1px solid #e6dcff!important;background:linear-gradient(180deg,#6a4aa8,#3a2568)!important;color:#fff!important;text-shadow:none!important;opacity:1!important;font-size:14px;font-weight:700;letter-spacing:.06em;box-shadow:0 2px 8px #0008}
  .rh-btn .dot{position:absolute!important;right:-2px!important;top:-2px!important;left:auto!important;width:11px!important;height:11px!important;border-radius:50%!important;border:1.5px solid #fff!important;background:#e2356b!important;padding:0!important;box-sizing:border-box!important}
  html body #layer>.overlay.rh-ov{position:fixed!important;inset:0!important;z-index:50!important;padding:0!important;display:block!important;background:#1d1238!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important}
  .rh-frame{display:block;width:100%;height:100%;border:0;background:#1d1238}
  .rh-on .screen,.rh-on #nav,.rh-on #pixi-stage{visibility:hidden!important}
  .fight-picker .fp-mode.fp-rh{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:9px;min-height:46px;padding:6px 12px}.fight-picker .fp-mode.fp-rh small{margin:0}.fight-picker:has(.fp-rh){max-height:94dvh;padding-top:16px}.fight-picker:has(.fp-rh) .fp-sub{margin-bottom:8px}.fight-picker:has(.fp-rh) .fp-section{margin-top:10px}.fight-picker:has(.fp-rh) .fp-actions{margin-top:12px}`;
  document.head.appendChild(st);
})();
