/* 🗝 套裝秘境(2026-12-20)+ 主線首通掉裝備。
 *
 * 套裝秘境:六套裝備各有一座秘境,一直開放、可以無限重刷,只會掉「那一套」的裝備,所以想要哪套就去刷哪座。
 *   每座 10 層,第 t 層 ≈ 主線第 TIERS[t-1] 關的敵人。玩家任一模式的主線進度 ≥ 該層關卡 - 10 就能打(第 1 層一律開放)。
 *   每次勝利必掉 1 件該套裝備(部位六選一,含頭飾);層數越高 UR / SR 機率越高(rarity())。
 *   第一次通過某層:再加 💎30,而且那一件至少是 SR。重打:🪙 300 + 60 × 層。
 *   存檔:S.dg = { [setId]: 已首通到第幾層 }。
 * 主線首通:每一關第一次通過掉 1 件。套裝由關卡決定(第 n 關 = 第 ((n-1) % 6) 套),所以每一套都有固定的主線關卡;
 *   第 10 倍數關(首領)至少 SR,第 50 倍數關 UR,其他 R 75% / SR 22% / UR 3%。四種模式各自的首通都會掉。
 * 戰鬥流程借用活動關卡:stage.ev = { id: 'dg', i: 層, n: 10, dg: setId }。 */
(function () {
  'use strict';
  const D = globalThis.DC, V = D && D.EquipV2Draft;
  if (!D || !V || !D.Game || !D.Events || !D.UI) return;
  const G = () => D.Game, UI = D.UI;
  const SET_IDS = (V.CORE_SET_IDS || Object.keys(V.SETS)).slice();   // 六套通用
  const MODE_IDS = V.MODE_SET_IDS || {};                              // 轉珠 / 連線 / 點消各 6 套專屬
  const ELEM_IDS = V.ELEM_SET_IDS || [];                              // 2026-12-21 元素套裝 6 套:秘境裡的怪物全是那個元素
  const GROUPS = [['core', '通用'], ['elem', '元素'], ['style', '流派'], ['puzzle', '轉珠'], ['chain', '連線'], ['tap', '點消']];
  const idsOf = g => g === 'core' ? SET_IDS : g === 'elem' ? ELEM_IDS : g === 'style' ? (V.STYLE_SET_IDS || []) : (MODE_IDS[g] || []);
  const groupOf = id => (V.SETS[id] && (V.SETS[id].mode || (V.SETS[id].el && 'elem') || (V.SETS[id].style && 'style'))) || 'core';
  const TIERS = [5, 15, 30, 50, 75, 100, 130, 170, 220, 280];
  const ICON = { moonflower: '🌙', ember: '🔥', starmetal: '⭐', rose: '🌹', butterfly: '🦋', whiteTea: '🍵', elFire: '🔥', elWater: '💧', elThunder: '⚡', elWind: '🌀', elIce: '❄', elGrass: '🌸', stShield: '🛡', stSummon: '🧸', stChase: '✨' };
  const esc = UI.esc || (x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));

  function best() { const s = G().s; return Math.max(0, ...(D.MODES || ['puzzle', 'auto', 'chain', 'tap']).map(m => (s.prog && s.prog[m] && s.prog[m].cleared) | 0)); }
  function rec() { const s = G().s; if (!s.dg || typeof s.dg !== 'object' || Array.isArray(s.dg)) s.dg = {}; return s.dg; }
  function rarity(t, R, minSR) {
    const ur = 0.01 + 0.012 * (t - 1), sr = 0.15 + 0.035 * (t - 1), x = R();
    const r = x < ur ? 'UR' : x < ur + sr ? 'SR' : 'R';
    return minSR && r === 'R' ? 'SR' : r;
  }
  function grant(out, opts, R) {
    const g = G();
    if (!(g.s.eqv >= 2 && g.s.gear)) { out.dropError = 'v2-save-not-ready'; return; }
    const gr = V.grantGear(g.s, opts, R);
    if (gr.ok) { g.s.gear = gr.save.gear; out.items.push(gr.uid); } else out.dropError = gr.err;
  }

  const DG = D.Dungeon = {
    TIERS, SET_IDS, ICON, rarity,
    cleared(setId) { return rec()[setId] | 0; },
    open(t) { return t === 1 || best() >= TIERS[t - 1] - 10; },
    can(setId, t) {
      if (!V.SETS[setId] || !(t >= 1 && t <= TIERS.length)) return 'none';
      if (!DG.open(t)) return 'locked';
      if (t > DG.cleared(setId) + 1) return 'order';
      return 'ok';
    },
    name(setId) { return V.SETS[setId] ? V.SETS[setId].name + '秘境' : '秘境'; },
    enter(setId, t, mode) {
      const c = DG.can(setId, t); if (c !== 'ok') return { ok: false, err: c };
      mode = mode || G().s.mode; DG.last = setId;
      const ev = { id: 'dg', i: t, n: TIERS.length, dg: setId, dgEl: V.SETS[setId].el || null };
      if (mode !== 'auto') D.PuzzleUI.start(TIERS[t - 1], ev); else D.BattleUI.start(TIERS[t - 1], ev);
      return { ok: true };
    },
    settle(stage, win, mode, rng) {
      const ev = stage.ev, t = ev.i, setId = ev.dg, R = rng || Math.random;
      const out = { first: false, gold: 0, gems: 0, leaf: 0, items: [], all: false, dg: setId };
      if (!win) return out;
      const p = rec();
      if (t === (p[setId] | 0) + 1) { p[setId] = t; out.first = true; out.gems = 30; }
      else out.gold = 300 + 60 * t;
      grant(out, { rarity: DG.roll(t, R, out.first), setId, source: 'dungeon' }, R);
      const g = G(); g.s.gold += out.gold; g.s.gems += out.gems;
      return out;
    },
    /* 保底(2026-12-24):所有秘境一起算,連續 PITY 次沒出 UR,下一次必定 UR。存檔 S.dgp */
    PITY: 30,
    pity() { return Math.max(0, Math.min(DG.PITY - 1, G().s.dgp | 0)); },
    roll(t, R, minSR) {
      const s = G().s; let r = rarity(t, R, minSR);
      if (DG.pity() >= DG.PITY - 1) r = 'UR';
      s.dgp = r === 'UR' ? 0 : DG.pity() + 1; return r;
    },
    /* 掃蕩:已通過的層可以直接領獎,每次用掉 1 次掃蕩次數(和主線共用),獎勵和重打一樣 */
    sweep(setId, t, times, rng) {
      const g = G(), info = g.sweepInfo(), R = rng || Math.random;
      if (DG.can(setId, t) !== 'ok' || t > DG.cleared(setId)) return { ok: false, err: 'not-cleared' };
      times = Math.min(times | 0, info.n); if (times < 1) return { ok: false, err: 'no-sweeps' };
      const out = { ok: true, times: 0, gold: 0, items: [] };
      for (let i = 0; i < times; i++) {
        const before = g.s.dgp; grant(out, { rarity: DG.roll(t, R, false), setId, source: 'dungeon' }, R);
        if (out.dropError) { g.s.dgp = before; break; }
        out.times++; out.gold += 300 + 60 * t;
      }
      if (!out.times) return { ok: false, err: out.dropError };
      const W = g.s.sweep; if (W.n >= info.max) W.t = Date.now(); W.n -= out.times;
      g.s.gold += out.gold; g.s.stats.sweeps = (g.s.stats.sweeps | 0) + out.times; g.save();
      return out;
    },
    /* 主線首通掉落(game.finish 的 hook 呼叫) */
    mainDrop(n, R, mode) {
      R = R || Math.random;
      const own = MODE_IDS[mode] || [];   // 轉珠 / 連線 / 點消的主線首通:一半機率掉該模式的專屬套裝(套裝同樣依關卡固定)
      const setId = own.length && R() < 0.5 ? own[(n - 1) % own.length] : SET_IDS[(n - 1) % SET_IDS.length];
      const rar = n % 50 === 0 ? 'UR' : n % 10 === 0 ? (R() < 0.15 ? 'UR' : 'SR') : (x => x < 0.03 ? 'UR' : x < 0.25 ? 'SR' : 'R')(R());
      const out = { items: [] }; grant(out, { rarity: rar, setId, source: 'main-first' }, R);
      return out;
    },
    mainSetOf(n) { return SET_IDS[(n - 1) % SET_IDS.length]; }
  };

  /* ---------- 介面 ---------- */
  const pct = x => Math.round(x * 1000) / 10 + '%';
  UI.dungeonHTML = (sel) => {
    sel = V.SETS[sel] ? sel : (UI._dgSel || SET_IDS[0]); UI._dgSel = sel;
    const grp = groupOf(sel), list = idsOf(grp);
    const set = V.SETS[sel], cl = DG.cleared(sel), nextT = Math.min(TIERS.length, cl + 1);
    let h = `<h3 style="margin:0 0 4px;letter-spacing:.15em">🗝 套裝秘境</h3>
      <div class="sub">${D.L('每套裝備一座秘境，可以無限重刷，只掉這一套（部位隨機，含頭飾）。層數越高，UR／SR 越容易出。', 'One dungeon per gear set. Replay as much as you like; drops are always this set (random slot, including head). Higher tiers give better rarity.')}</div>
      <div class="seg dg-groups" style="display:flex;gap:6px;margin:10px 0 4px">${GROUPS.map(([g, nm]) => `<button class="${g === grp ? 'on' : ''}" data-act="dgset" data-s="${idsOf(g)[0]}" style="flex:1">${nm}</button>`).join('')}</div>
      ${grp === 'elem' ? `<div class="sub" style="margin:2px 0">${D.L('元素套裝四種模式都有效。秘境裡的怪物（和首領的元素護盾）全是這個元素，帶能跟它起反應的角色去打。', 'Element sets work in every mode. Every monster here (and the boss shield) is this element: bring characters that react with it.')}</div>` : grp === 'style' ? `<div class="sub" style="margin:2px 0">${D.L('流派套裝四種模式都有效：護盾隊、召喚隊、追擊隊各一套。', 'Playstyle sets work in every mode: one each for shield, summon and follow-up teams.')}</div>` : grp !== 'core' ? `<div class="sub" style="margin:2px 0">${D.L('這一組只在「' + GROUPS.find(x => x[0] === grp)[1] + '」模式有效，用那個模式去打最合適。', 'These sets only work in that mode.')}</div>` : ''}
      <div class="seg dg-sets" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px">${list.map(id => `<button class="${id === sel ? 'on' : ''}" data-act="dgset" data-s="${id}" style="flex:1 1 30%">${ICON[id] || '✦'} ${esc(V.SETS[id].name)}<small style="display:block;opacity:.75">${DG.cleared(id)}/${TIERS.length}</small></button>`).join('')}</div>
      <div class="sub" style="margin-bottom:6px"><b>${esc(set.name)}</b>・2 件：${esc(UI.gearSetText ? UI.gearSetText(sel, 2) : '')}<br>4 件：${esc(UI.gearSetText ? UI.gearSetText(sel, 4) : '')}</div>`;
    h += `<div class="dg-info">${D.L(`再 ${DG.PITY - DG.pity()} 次內必出 UR・剩餘掃蕩 ${G().sweepInfo().n} 次`, `UR guaranteed within ${DG.PITY - DG.pity()} runs · ${G().sweepInfo().n} sweeps left`)}</div>`;
    if (UI._dgGot) { h += UI._dgGot; UI._dgGot = ''; }
    TIERS.forEach((n, k) => {
      const t = k + 1, c = DG.can(sel, t), done = t <= cl, ur = 0.01 + 0.012 * k, sr = 0.15 + 0.035 * k;
      const lock = c === 'locked' ? D.L(`主線任一模式打到第 ${n - 10} 關開放`, `Unlocks at main stage ${n - 10}`) : c === 'order' ? D.L('先通過上一層', 'Clear the previous tier first') : '';
      h += `<div class="evs${c === 'ok' ? (t === nextT && !done ? ' next' : '') : ' lock'}"><span class="evn">${done ? '✓' : t}</span>
        <div class="ev-m"><b>${D.L(`第 ${t} 層`, `Tier ${t}`)}・${D.L(`約主線 ${n} 關`, `≈ stage ${n}`)}</b>
        <small>${lock || (D.L('必掉 1 件', '1 piece guaranteed') + `・UR ${pct(ur)}・SR ${pct(sr)}` + (done ? D.L(`・重打 🪙${300 + 60 * t}`, ` · replay 🪙${300 + 60 * t}`) : D.L('・首通 💎30＋至少 SR', ' · first clear 💎30 + SR or better')))}</small></div>
        ${c === 'ok' ? `<span class="dg-btns"><button class="btn ${done ? '' : 'gold '}sm" data-act="dggo" data-s="${sel}" data-t="${t}">${done ? D.L('重刷', 'Farm') : D.L('挑戰', 'Go')}</button>${done ? `<button class="btn gold sm" data-act="dgsweep" data-s="${sel}" data-t="${t}">${D.L('掃蕩', 'Sweep')}</button>` : ''}</span>` : ''}</div>`;
    });
    h += `<p class="sub" style="margin-top:8px">${D.L('用首頁目前選的模式打（轉珠／自動／連線／點消都可以）。主線每一關第一次通過也會掉 1 件，套裝由關卡決定：第 1、7、13… 關月影，第 2、8… 關赤焰，依序輪替。', 'Uses the mode selected on Home. Every main stage also drops 1 piece on its first clear; the set is fixed per stage (1, 7, 13… Moonflower; 2, 8… Ember; and so on).')}</p>`;
    return h;
  };
  /* 套裝效果文字(裝備工坊也用) */
  UI.gearSetText = (setId, k) => {
    const s = V.SETS[setId]; if (!s) return '';
    if (s.two.text) return k === 2 ? s.two.text : s.four.text;
    const names = { critRate: '暴擊率', dotDamage: '持續傷害', energyRegen: '能量回復', hpPct: '生命', effectHit: '效果命中', healingBonus: '治療加成' };
    if (k === 2) return (names[s.two.stat] || s.two.stat) + ' +' + s.two.value + '%';
    const f = s.four;
    return ({
      attackUp: `暴擊時自身攻擊 +${f.value}%，${f.turns} 回合`,
      bonusDotHit: `持續傷害結算時 ${f.chance}% 機率再追加一次`,
      speedUp: `放大招後速度 +${f.value}%（技能冷卻加快），${f.turns} 回合`,
      shield: `受到攻擊時獲得 ${f.value}% 最大生命的護盾`,
      teamSpeedUp: `控制成功時全隊速度 +${f.value}%，${f.turns} 回合`,
      targetDamageReduction: `治療隊友時受到傷害 -${f.value}%，${f.turns} 回合`
    })[f.effect] + (f.react ? '；' + f.react : '') || '';
  };
  /* 主線勝利結算裡的「首通掉落」區塊 */
  UI.gearDropHTML = r => {
    const ids = (r && r.gearDrops) || [], save = G().s; if (!ids.length && !(r && r.gearDropError)) return '';
    const names = { hp: '生命', atk: '攻擊', def: '防禦' };
    const rows = ids.map(id => save.gear && save.gear.items[id]).filter(Boolean).map(it => `<div class="ev-drop r-${it.rarity}"><span class="rar r${it.rarity}">${it.rarity}</span>${D.GearArt ? D.GearArt.img(it, '', 36) : `<span class="bi">${ICON[it.setId] || '✦'}</span>`}<b>${esc(it.name)}</b><small>${esc(Object.entries(it.mainStat || {}).map(([k, v]) => (names[k] || k) + ' +' + v + '%').join('・'))}</small></div>`).join('');
    return `<div class="ev-res"><div class="sub">${D.L('🎁 首通掉落', '🎁 First-clear drop')}</div>${rows ? `<div class="ev-drops">${rows}</div>` : ''}${r.gearDropError ? `<div class="sub" style="color:#f2c29a">${D.L('⚠ 裝備庫已滿，這次的裝備沒有放進背包。', '⚠ Inventory full: this drop was not added.')}</div>` : ''}</div>`;
  };

  /* 活動頁最上面放秘境入口 */
  const evHTML0 = UI.eventsHTML;
  if (evHTML0) UI.eventsHTML = (...a) => {
    const h = evHTML0(...a), card = `<div class="evs next dg-entry" style="margin:8px 0"><span class="evn">🗝</span><div class="ev-m"><b>${D.L('套裝秘境', 'Set Dungeons')}</b><small>${D.L('六套各一座・無限重刷・必掉指定套裝', 'One per set · unlimited replays · always drops that set')}</small></div><button class="btn gold sm" data-act="dungeon">${D.L('前往', 'Open')}</button></div>`;
    const i = h.indexOf('</h3>'); return i >= 0 ? h.slice(0, i + 5) + card + h.slice(i + 5) : card + h;
  };
  const ACT = UI.ACT; if (!ACT) return;
  ACT.dungeon = d => { UI.sheet(UI.dungeonHTML(d && d.s)); };
  ACT.dgset = (d, el) => { const sh = el && el.closest('.sheet'); if (sh) sh.innerHTML = UI.dungeonHTML(d.s); else UI.sheet(UI.dungeonHTML(d.s)); D.sfx && D.sfx('tap'); };
  ACT.dgsweep = (d, el) => {
    const inf = G().sweepInfo(); if (!inf.n) return UI.toast(D.L('掃蕩次數用完了，等它恢復或到商店補充', 'No sweeps left. Wait for them to refill or visit the shop'));
    const go = k => {
      const r = DG.sweep(d.s, +d.t, k); if (!r.ok) return UI.toast(r.err === 'inventory-full' ? D.L('裝備庫滿了，先整理一下', 'Gear storage is full') : D.L('現在不能掃蕩', 'Cannot sweep now'));
      const c = { UR: 0, SR: 0, R: 0 }; r.items.forEach(id => { const it = G().s.gear.items[id]; if (it) c[it.rarity]++; });
      UI._dgGot = `<div class="dg-got"><b>${D.L(`掃蕩 ${r.times} 次`, `${r.times} sweeps`)}</b>${['UR', 'SR', 'R'].filter(q => c[q]).map(q => `<span class="dg-q q${q}">${q} ×${c[q]}</span>`).join('')}<span>🪙 ${r.gold}</span></div>`;
      UI.updateRes && UI.updateRes(); D.sfx && D.sfx('drop'); ACT.dgset({ s: d.s }, el);
    };
    if (inf.n < 2) return go(1);
    UI.dialog(D.L('要掃蕩幾次？', 'How many sweeps?'), D.L(`${esc(V.SETS[d.s].name)}・第 ${d.t} 層，剩 ${inf.n} 次`, `Tier ${d.t}, ${inf.n} left`), [{ t: D.L('1 次', '1'), fn: () => go(1) }, { t: D.L(`全部 ${inf.n} 次`, `All ${inf.n}`), cls: 'primary', fn: () => go(inf.n) }]);
  };
  ACT.dggo = d => {
    const t = +d.t, c = DG.can(d.s, t);
    if (c !== 'ok') { UI.toast(c === 'locked' ? D.L(`主線打到第 ${TIERS[t - 1] - 10} 關開放`, 'Locked') : D.L('先通過上一層', 'Clear the previous tier first')); return; }
    while (UI.stack && UI.stack.length) UI.close(UI.stack[UI.stack.length - 1], true);
    DG.enter(d.s, t); D.sfx && D.sfx('tap');
  };
})();
