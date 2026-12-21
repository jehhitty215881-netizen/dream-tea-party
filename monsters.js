/* 👾 怪物外觀與怪物圖鑑(2026-12-20)
 * 36 隻新怪物 = 6 系(魔獸 / 植物 / 幽靈 / 魔像 / 龍族 / 精靈)× 6 種(一般 / 精英 / 首領 / 火 / 冰 / 暗)。
 * 圖:assets/monsters/art/<系>-<種>.webp(scripts/slice_equipment_framed.py 從 assets/monsters/source/monsters-sheet.png 切出,同一個 6×6 版型)。
 * 只換「外觀與名字」,敵人的數值、技能、盾、行為都不變(那些仍由原本的敵人種類決定)。
 * 分配規則(依關卡):
 *   第 n 關屬於第 k = ⌊(n-1)/10⌋ 段,系別 = 第 (k mod 6) 系 → 每 10 關換一個系。
 *   首領 → 那一系的「首領」。最後一波的非首領 → 「精英」。其他小怪 → 「一般」;
 *   但第 61 關以後依段落輪流換成屬性版:第 61~120 關火、121~180 關冰、181~240 關暗,之後再從一般開始輪。
 * 怪物圖鑑:S.mdex[外觀 id] = { s: 遇到次數, k: 擊敗的場次 };遇到過才顯示,打贏過才算收集。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D) return;
  const FAM = [
    { id: 'beast', name: '魔獸系', icon: '🐾' }, { id: 'plant', name: '植物系', icon: '🌿' }, { id: 'ghost', name: '幽靈系', icon: '👻' },
    { id: 'golem', name: '魔像系', icon: '💎' }, { id: 'dragon', name: '龍族系', icon: '🐉' }, { id: 'fairy', name: '精靈系', icon: '🦋' }
  ];
  const TIER = [
    { id: 'normal', name: '一般' }, { id: 'elite', name: '精英' }, { id: 'boss', name: '首領' },
    { id: 'fire', name: '火屬型' }, { id: 'ice', name: '冰屬型' }, { id: 'dark', name: '暗／異界型' }
  ];
  const NAMES = {
    beast: ['紫霧小狼', '月紋戰狼', '夢魘狼王', '焰鬃狼', '霜晶狼', '虛影狼'],
    plant: ['迷夢菇菇', '玫瑰菇長', '貪食玫瑰后', '熾焰蓮', '冰晶蓮', '幽暗噬花'],
    ghost: ['茶會幽靈', '紳士幽靈', '月鐮死神', '焰魂幽靈', '霜語幽靈', '鎖鏈沙漏'],
    golem: ['紫晶魔像', '金紋魔像', '晶冠巨像', '熔岩魔像', '冰晶魔像', '虛空魔像'],
    dragon: ['紫翼幼龍', '月紋飛龍', '月冠龍王', '赤焰龍', '霜晶龍', '暗影龍'],
    fairy: ['夢光蝶', '紫翼精靈', '夢境精靈女王', '焰翼精靈', '霜翼精靈', '暗翼精靈']
  };
  const ALL = [];
  FAM.forEach(f => TIER.forEach((t, j) => ALL.push({ id: f.id + '-' + t.id, fam: f.id, tier: t.id, name: NAMES[f.id][j], famName: f.name, tierName: t.name })));
  const BY = Object.fromEntries(ALL.map(m => [m.id, m]));
  const src = (id, full) => 'assets/monsters/' + (full ? 'full/' : 'art/') + id + '.webp';   // full = 方形滿版(戰鬥卡片用),art = 圓角(圖鑑用)

  /* 第 n 關的系別與小怪屬性 */
  function stageTheme(n) {
    const k = Math.floor((Math.max(1, n | 0) - 1) / 10), fam = FAM[k % FAM.length].id;
    const cyc = Math.floor(k / FAM.length) % 4;   // 0 一般、1 火、2 冰、3 暗
    return { fam, mob: ['normal', 'fire', 'ice', 'dark'][cyc] };
  }
  function skinFor(n, isBoss, isElite) {
    const t = stageTheme(n);
    return t.fam + '-' + (isBoss ? 'boss' : isElite ? 'elite' : t.mob);
  }
  /* 把關卡裡每隻敵人套上外觀(skin)與新名字;原本的種類 id 保留(行為照舊) */
  function dress(stage, n) {
    if (!stage || !Array.isArray(stage.waves) || stage._dressed) return stage;
    const last = stage.waves.length - 1;
    stage.waves.forEach((w, wi) => (w || []).forEach(e => {
      if (!e) return;
      const sk = skinFor(n, !!e.boss, wi === last && !e.boss);
      e.skin = sk; e.baseName = e.baseName || e.name; e.name = BY[sk].name;
    }));
    stage._dressed = true; return stage;
  }
  const wrap = (obj, key) => {
    const f = obj && obj[key]; if (typeof f !== 'function' || f._mon) return;
    const g = function (n) { return dress(f.apply(this, arguments), n); }; g._mon = true; obj[key] = g;
  };
  wrap(D, 'makeStage');
  if (D.PZ) wrap(D.PZ, 'makePuzzleStage');
  if (D.Tower) { const mk = D.Tower.make; if (mk && !mk._mon) { D.Tower.make = function (f, mode) { return dress(mk.apply(this, arguments), D.Tower.stageN(f)); }; D.Tower.make._mon = true; } }

  /* 敵人圖:有外觀就用新圖 */
  const img = (sk, cls, full) => BY[sk] ? `<img class="mon-art${full ? ' full' : ''}${cls ? ' ' + cls : ''}" src="${src(sk, full)}" alt="${BY[sk].name}" draggable="false" loading="lazy" decoding="async">` : '';
  if (D.BattleUI && D.BattleUI.enemySvg) {
    const old = D.BattleUI.enemySvg;
    D.BattleUI.enemySvg = function (id, c, skin) { return skin && BY[skin] ? img(skin, '', true) : old.apply(this, arguments); };
  }

  /* 怪物圖鑑紀錄:每場結束時記下遇到 / 擊敗 */
  function rec() { const s = D.Game.s; if (!s.mdex || typeof s.mdex !== 'object' || Array.isArray(s.mdex)) s.mdex = {}; return s.mdex; }
  if (D.Game && D.Game.finish && !D.Game.finish._mon) {
    const fin = D.Game.finish;
    D.Game.finish = function (result, stage) {
      try {
        const m = rec(), seen = new Set();
        (stage && stage.waves || []).forEach(w => (w || []).forEach(e => { if (e && e.skin) seen.add(e.skin); }));
        seen.forEach(sk => { const r = m[sk] || (m[sk] = { s: 0, k: 0 }); r.s++; if (result === 'win') r.k++; });
      } catch (e) { /* 圖鑑紀錄失敗不影響結算 */ }
      return fin.apply(this, arguments);
    };
    D.Game.finish._mon = true;
  }

  /* 裝備名字跟著美術(舊存檔一次改好):遊戲開好之後執行 */
  const fixGearNames = () => { try { const V = D.EquipV2Draft, G = D.Game; if (V && V.renameAll && G && G.s && V.renameAll(G.s)) G.save(); } catch (e) { /* 只是顯示名稱 */ } };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(fixGearNames, 0)); else setTimeout(fixGearNames, 0); }

  const MON = D.Monsters = { FAM, TIER, ALL, BY, src, stageTheme, skinFor, dress, img,
    progress() { const m = rec(); return { seen: ALL.filter(x => m[x.id] && m[x.id].s).length, beaten: ALL.filter(x => m[x.id] && m[x.id].k).length, total: ALL.length }; } };

  /* ---------- 怪物圖鑑頁 ---------- */
  const UI = D.UI; if (!UI) return;
  const esc = UI.esc || (x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  function where(m) {
    const fi = FAM.findIndex(f => f.id === m.fam), ti = TIER.findIndex(t => t.id === m.tier);
    const first = fi * 10 + 1;   // 第一次出現的那一段
    if (m.tier === 'boss') return `第 ${first + 9} 關等首領關（每 60 關輪一次）`;
    if (m.tier === 'elite') return `第 ${first}～${first + 9} 關的最後一波`;
    const cyc = { normal: 0, fire: 1, ice: 2, dark: 3 }[m.tier], a = cyc * 60 + first;
    return `第 ${a}～${a + 9} 關起（每 240 關輪一次）`;
    void ti;
  }
  UI.monDexHTML = (sel) => {
    const m = rec(), p = MON.progress();
    let h = `<h3 style="margin:0 0 4px;letter-spacing:.15em">👾 怪物圖鑑</h3><div class="sub">已遇到 ${p.seen}／${p.total}・已擊敗 ${p.beaten}／${p.total}。打贏過才會點亮，遇到過會顯示名字。</div>`;
    h += '<div class="mon-grid">';
    FAM.forEach(f => {
      h += `<div class="mon-fam">${f.icon} ${f.name}</div>`;
      TIER.forEach(t => {
        const x = BY[f.id + '-' + t.id], r = m[x.id] || { s: 0, k: 0 }, st = r.k ? 'got' : r.s ? 'seen' : 'none';
        h += `<button type="button" class="mon-cell ${st}${t.id === 'boss' ? ' boss' : ''}" data-act="mondetail" data-id="${x.id}">${img(x.id)}<b>${st === 'none' ? '？？？' : esc(x.name)}</b><small>${t.name}</small></button>`;
      });
    });
    h += '</div>';
    if (sel && BY[sel]) {
      const x = BY[sel], r = m[sel] || { s: 0, k: 0 };
      h += `<div class="mon-detail">${r.s ? img(sel, 'big') : '<div class="mon-q">？</div>'}<div><b>${r.s ? esc(x.name) : '尚未遇到'}</b><small>${x.famName}・${x.tierName}</small><small>出現：${where(x)}</small><small>遇到 ${r.s} 場・擊敗 ${r.k} 場</small></div></div>`;
    }
    return h;
  };
  const ACT = UI.ACT;
  if (ACT) {
    ACT.mondex = () => UI.sheet(UI.monDexHTML());
    ACT.mondetail = (d, el) => { const sh = el && el.closest('.sheet'); const html = UI.monDexHTML(d.id); if (sh) { sh.innerHTML = html; const det = sh.querySelector('.mon-detail'); if (det) det.scrollIntoView({ block: 'nearest' }); } else UI.sheet(html); };
  }
  /* 圖鑑畫面最上面加入口 */
  if (UI.RENDER && !UI._monDexHooked) {
    UI._monDexHooked = true;
    const R0 = Object.getOwnPropertyDescriptor(UI.RENDER, 'dex') ? null : null; void R0;
    const prev = UI.RENDER.dex;
    if (typeof prev === 'function') {
      UI.RENDER.dex = function () {
        const r = prev.apply(this, arguments);
        const scr = document.querySelector('#s-dex .scroll');
        if (scr && !scr.querySelector('.mon-entry')) {
          const p = MON.progress();
          scr.insertAdjacentHTML('afterbegin', `<button type="button" class="btn mon-entry" data-act="mondex" style="display:flex;align-items:center;gap:10px;width:100%;margin:8px 0">${img('dragon-boss', 'tiny')}<span style="flex:1;text-align:left"><b>👾 怪物圖鑑</b><br><small>已擊敗 ${p.beaten}／${p.total}</small></span><span>›</span></button>`);
        }
        return r;
      };
    }
  }
  if (typeof document !== 'undefined' && !document.getElementById('mon-css')) {
    const st = document.createElement('style'); st.id = 'mon-css';
    st.textContent = '.mon-art{display:block;width:100%;height:100%;object-fit:cover;border-radius:12px}' +
      'html body .u.enemy .u-art:has(.mon-art),html body #s-puzzle .pz-enemies .u.enemy .u-art:has(.mon-art),html body #s-battle .u.enemy .u-art:has(.mon-art){transform:none!important;inset:0!important;width:100%!important;height:100%!important;left:0!important;top:0!important;background:#221538!important}' +
      'html body .u.enemy .u-art .mon-art.full,html body #s-puzzle .pz-enemies .u.enemy .u-art .mon-art.full{width:100%!important;height:100%!important;object-fit:contain!important;object-position:50% 45%!important;border-radius:0!important;transform:none!important;filter:none!important}' +
      'html body .u.enemy.boss .u-art .mon-art.full{transform:none!important}' +
      'html body .u.enemy .u-name,html body .u.enemy .u-hp{z-index:3}' +
      '.ei-art .mon-art,.oi .mon-art{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:inherit!important}' +
      '.mon-art.tiny{width:42px;height:42px;flex:none}.mon-art.big{width:96px;height:96px;flex:none}' +
      '.mon-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:8px}' +
      '.mon-fam{grid-column:1/-1;margin:8px 0 0;font-weight:700;color:#f6f3fd;letter-spacing:.1em}' +
      '.mon-cell{display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px;border-radius:9px;min-width:0;border:1px solid rgba(233,228,241,.35);background:rgba(33,19,57,.7);color:inherit}' +
      '.mon-cell .mon-art{aspect-ratio:1;height:auto;border-radius:8px}.mon-cell b{font-size:9px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.mon-cell small{font-size:8px;opacity:.7}' +
      '.mon-cell.boss{border-color:rgba(237,230,250,.8)}.mon-cell.none .mon-art{filter:brightness(.18) blur(1.5px)}.mon-cell.seen .mon-art{filter:grayscale(.85) brightness(.7)}' +
      '.mon-detail{position:sticky;bottom:0;display:flex;gap:12px;align-items:center;margin-top:10px;padding:10px;border-radius:14px;border:1px solid rgba(233,228,241,.5);background:linear-gradient(145deg,rgba(64,47,95,.98),rgba(24,15,40,.99))}' +
      '.mon-detail b{display:block}.mon-detail small{display:block;opacity:.8;font-size:11px}.mon-q{width:96px;height:96px;display:grid;place-items:center;font-size:40px;border-radius:12px;background:#1d1230}';
    (document.head || document.documentElement).appendChild(st);
  }
})();
