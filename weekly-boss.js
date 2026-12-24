/* 夢境茶會 — 每週首領(DC.WB)2026-12-24
 * 每週一換一隻(5 隻輪流),牠打不倒:在限定回合內打出越多傷害,分數越高。每隻怕兩種流派,隊伍啟動其中一種,傷害 +50%。
 * 首領攻擊依「你隊伍的血量」計算,每回合變痛一點,所以新手和老手都撐得到差不多的回合;分數差在輸出。
 * 分數 = 傷害 ÷ REF[模式] × 1000(1000 分 ≈ Lv.60、沒有裝備的普通隊伍),四種模式可以互相比。
 * 存檔 S.wb = { w: 第幾週, b: { 模式: 最高分 }, c: 已領到第幾階, n: 這週打了幾場, hi: 歷史最高 }。不限次數,只留最高分,沒有連線、沒有伺服器。
 * 流程借用活動關卡:stage.ev = { id: 'wb', i: 1, n: 1, wb: 首領編號 }。REF 用機器人量(docs/weekly-boss.md),角色平衡大改後要重量。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D || !D.Game || !D.Battle || !D.PZ) return;
  const G = () => D.Game, L = (zh, en) => (D.L ? D.L(zh, en) : zh), HP = 1e12, WEAK = 0.5, UNLOCK = 10;
  const BOSS = [
    { id: 'wolf', kit: 'unicorn', skin: 'beast-boss', zh: '夢魘狼王', en: 'Nightmare Wolf King', weak: ['steal', 'burst'], tip: ['會越來越狂暴。偷走牠的攻擊力，或集中火力速攻。', 'It grows wilder every turn. Steal its strength, or hit hard and fast.'] },
    { id: 'plant', kit: 'hatter', skin: 'plant-boss', zh: '貪食玫瑰后', en: 'Ravenous Rose Queen', weak: ['dot', 'heal'], tip: ['會讓隊伍中毒。用持續傷害慢慢燒牠，或用治療反過來打牠。', 'It poisons your team. Burn it down over time, or turn your healing into damage.'] },
    { id: 'ghost', kit: 'lord', skin: 'ghost-boss', zh: '月鐮死神', en: 'Moonscythe Reaper', weak: ['shield', 'dusk'], tip: ['會讓隊伍防禦下降。撐起厚盾反擊，或看準日夜切換的瞬間。', 'It lowers your defence. Strike back from behind thick shields, or time the change of day and night.'] },
    { id: 'golem', kit: 'clockbeast', skin: 'golem-boss', zh: '晶冠巨像', en: 'Crystal Crown Colossus', weak: ['ctrl', 'haste'], tip: ['會拖慢隊伍。先控制住牠，或用更快的節拍蓋過牠。', 'It slows your team. Lock it down first, or outpace it.'] },
    { id: 'dragon', kit: 'abyss', skin: 'dragon-boss', zh: '月冠龍王', en: 'Mooncrown Dragon King', weak: ['duo', 'luck'], tip: ['什麼招都會一點。找兩個人一起上，或賭一把大的。', 'It knows a bit of everything. Bring a pair, or bet big.'] }
  ];
  const LIMIT = { auto: 12, puzzle: 8, chain: 8, tap: 8 }, REF = D.WB_REF = { auto: 710000, puzzle: 130000, chain: 580000, tap: 1600000 };
  /* hit = 首領每次攻擊約佔隊伍血量幾成(自動 = 單一角色);grow = 每回合變痛多少 */
  const ATK = { auto: { hit: 0.34, grow: 0.07 }, puzzle: { hit: 0.34, grow: 0.12 }, chain: { hit: 0.32, grow: 0.12 }, tap: { hit: 0.3, grow: 0.12 } };
  const RW = [
    { p: 1, r: 'D', gold: 2000, gems: 20 }, { p: 300, r: 'C', gems: 20, leaf: 1 }, { p: 800, r: 'B', gems: 30, leaf: 1 },
    { p: 1600, r: 'A', gems: 40, leaf: 2 }, { p: 3500, r: 'S', gems: 50, leaf: 2 }, { p: 8000, r: 'SS', gems: 60, leaf: 3 }
  ];
  const MODES = ['puzzle', 'auto', 'chain', 'tap'], int = (v, a, b) => Math.max(a, Math.min(b, Math.floor(Number(v)) || 0));
  const dayNum = s => { const [y, m, d] = (s || (D.Hub ? D.Hub.dayKey() : new Date().toISOString().slice(0, 10))).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
  const weekOf = s => Math.floor((dayNum(s) + 3) / 7);
  const rec = () => {
    const s = G().s, o = s.wb && typeof s.wb === 'object' && !Array.isArray(s.wb) ? s.wb : {}, w = weekOf(), b = o.b && typeof o.b === 'object' ? o.b : {}, old = int(o.w, 0, 1e6);
    const keep = old >= w;   // 新的一週才重置;手機時間往回調不會重領
    return (s.wb = { w: keep ? old : w, b: Object.fromEntries(MODES.map(m => [m, keep ? int(b[m], 0, 1e7) : 0])), c: keep ? int(o.c, 0, RW.length) : 0, n: keep ? int(o.n, 0, 1e5) : 0, hi: int(o.hi, 0, 1e7) });
  };
  const bossNo = () => rec().w % BOSS.length, styleOn = (ids, no) => { const a = D.Style && D.Style.active ? D.Style.active(ids) : {}; return BOSS[no].weak.filter(k => a[k]); };
  const rankOf = p => { let r = '-'; for (const x of RW) if (p >= x.p) r = x.r; return r; };
  const W = D.WB = {
    BOSS, RW, LIMIT, REF, ATK, WEAK, UNLOCK, weekOf, rec, bossNo, rankOf, styleOn,
    open: () => Math.max(...MODES.map(m => (G().s.prog[m] && G().s.prog[m].cleared) | 0)) >= UNLOCK,
    best: () => Math.max(0, ...Object.values(rec().b)),
    daysLeft: () => (rec().w + 1) * 7 - 3 - dayNum(),
    points: (dmg, m) => Math.max(0, Math.round(dmg / REF[m] * 1000)),
    /* 關卡:只有一隻首領 */
    make(no, m) {
      const b = BOSS[no] || BOSS[0]; let n = 5; while (n < 400 && D.bossOf(n) !== b.kit) n += 5;
      const st = m === 'auto' ? D.makeStage(n) : D.PZ.makePuzzleStage(n), w = st.waves[st.waves.length - 1], e = Object.assign({}, w.find(x => x.id === b.kit) || w[0]);
      Object.assign(e, { name: b.zh, baseName: b.zh, skin: b.skin, boss: true, n: 1, def: m === 'auto' ? 60 : e.def, barrier: null, shield: null, eshield: null, revive: undefined, enrage: null });
      return { n: 1, boss: true, waves: [[e]], traits: [], barriers: [], shields: [], name: '每週首領', rewardGold: 0, gemFirst: 0, gemRepeat: 0 };
    },
    /* 開打前:血量改成打不完,攻擊依隊伍血量決定 */
    setup(b, no, m) {
      const e = b.enemies[0], A = ATK[m]; e.maxHp = e.hp = HP; b._wb = { no, m, limit: LIMIT[m], grow: A.grow, weak: styleOn((b.allies || b.units).map(u => u.id || (u.spec && u.spec.id)), no).length > 0 };
      if (m === 'auto') { const al = b.allies, h = al.reduce((a, u) => a + u.maxHp, 0) / al.length, df = al.reduce((a, u) => a + u.def, 0) / al.length; e.atk = Math.max(1, Math.round(h * A.hit * (100 + df) / 100)); }
      else { e.atk = Math.max(1, Math.round(b.maxHp * A.hit)); e.atk0 = e.atk; e.cdMax = 2; e.cd = 2; }
      return b;
    },
    dmg: b => { const e = b.enemies[0]; return e ? Math.max(0, Math.round(HP - e.hp)) : 0; },
    turn: b => b._wb ? Math.min(b._wb.limit, b._wb.m === 'auto' ? Math.max(1, b.round) : (b._wbt | 0) + 1) : 0,
    enter(mode) {
      if (!W.open()) return { ok: false, err: 'locked' }; mode = mode || G().s.mode; const ev = { id: 'wb', i: 1, n: 1, wb: 1, no: bossNo() };
      if (mode !== 'auto') D.PuzzleUI.start(1, ev); else D.BattleUI.start(1, ev); return { ok: true };
    },
    /* 結算:不管撐完還是倒下,都算分;新達到的階段馬上發獎 */
    settle(stage, win, mode) {
      const m = LIMIT[mode] ? mode : 'puzzle', b = W.cur, dm = b ? W.dmg(b) : 0, r = rec(), p = W.points(dm, m), old = r.b[m], out = { wb: 1, first: false, gold: 0, gems: 0, leaf: 0, items: [], pts: p, dmg: dm, old, neu: p > old, m, no: stage.ev.no, weak: !!(b && b._wb && b._wb.weak), team: G().s.team.slice(), up: [] };
      r.n++; if (p > old) r.b[m] = p; r.hi = Math.max(r.hi, p); const top = Math.max(...Object.values(r.b));
      while (r.c < RW.length && top >= RW[r.c].p) { const x = RW[r.c++]; out.gold += x.gold || 0; out.gems += x.gems || 0; out.leaf += x.leaf || 0; out.up.push(x.r); }
      const s = G().s; s.gold += out.gold; s.gems += out.gems; s.leaf = (s.leaf | 0) + out.leaf; W.last = out; return out;
    }
  };

  /* ---------- 引擎:回合上限、越打越痛、弱點流派 ---------- */
  const wrap = (o, k, f) => { const g = o[k]; o[k] = function (...a) { return f.call(this, (...x) => g.apply(this, x), ...a); }; };
  const B = D.Battle.prototype, P = D.PZ.Puzzle.prototype;
  wrap(B, 'beginRound', function (run) {
    const w = this._wb; if (!w || this.result) return run();
    if (this.round >= w.limit) { this.result = 'win'; this.emit({ type: 'end', result: 'win' }); return; }
    if (this.round > 0 && this.enemies[0]) this.enemies[0].atk = Math.round(this.enemies[0].atk * (1 + w.grow)); return run();
  });
  wrap(B, 'hurt', function (run, t, d, info) { return run(t, this._wb && this._wb.weak && t && t.side === 'E' ? d * (1 + WEAK) : d, info); });
  wrap(P, '_hit', function (run, ev, e, amount, src, tick) { return run(ev, e, this._wb && this._wb.weak ? amount * (1 + WEAK) : amount, src, tick); });
  wrap(P, '_endTurn', function (run, ev, skip) {
    const r = run(ev, skip), w = this._wb; if (!w || this.result) return r; this._wbt = (this._wbt | 0) + 1; const e = this.enemies[0]; if (e) { e.atk = Math.round(e.atk * (1 + w.grow)); if (e.atk0) e.atk0 *= 1 + w.grow; }
    if (this._wbt >= w.limit) { this.result = 'win'; ev.push({ t: 'end', result: 'win' }); } return r;
  });

  /* ---------- 介面 ---------- */
  const UI = D.UI; if (!UI || !UI.ACT || typeof document === 'undefined') return;
  const ACT = UI.ACT, esc = UI.esc, num = n => Math.round(n).toLocaleString('en-US'), img = b => 'assets/monsters/full/' + b.skin + '.webp', nameOf = b => L(b.zh, b.en), MN = { puzzle: ['🔮', '轉珠', 'Puzzle'], auto: ['⚔', '自動', 'Auto'], chain: ['🔗', '連線', 'Chain'], tap: ['👆', '點消', 'Tap'] };
  const sty = k => `${D.Style.INFO[k].ic} ${D.Style.name(k)}`, rw = x => [x.gold ? '🪙' + x.gold : '', x.gems ? '💎' + x.gems : '', x.leaf ? '🍃' + x.leaf : ''].filter(Boolean).join(' ');
  W.todo = () => W.open() && !rec().n;
  W.info = b => `${L('第', 'Turn')} ${W.turn(b)}/${b._wb.limit}${L(' 回合', '')}・${L('傷害', 'DMG')} ${num(W.dmg(b))}`;
  W.title = () => L('👑 每週首領', '👑 Weekly Boss');
  const html = () => {
    const no = bossNo(), b = BOSS[no], r = rec(), g = G(), mode = MODES.includes(g.s.mode) ? g.s.mode : 'puzzle', best = W.best(), on = styleOn(g.s.team, no), nx = RW.find(x => best < x.p), next = BOSS[(no + 1) % BOSS.length], d = W.daysLeft();
    let h = `<h3 class="wb-h">${W.title()}</h3>`;
    if (!W.open()) return h + `<div class="ev-empty"><div class="ev-big">👑</div><b>${L(`通關第 ${UNLOCK} 關開放`, `Unlocks after stage ${UNLOCK}`)}</b><small>${L('任何一種玩法打到第 10 關就能挑戰。', 'Reach stage 10 in any mode to take it on.')}</small></div>`;
    h += `<div class="wb-top"><img src="${img(b)}" alt=""><div><b>${esc(nameOf(b))}</b><small>${L(`還剩 ${d} 天，週一換下一隻`, `${d} day${d > 1 ? 's' : ''} left, a new boss every Monday`)}</small><p>${L(b.tip[0], b.tip[1])}</p></div></div>
      <div class="wb-weak"><span>${L('弱點流派', 'Weak to')}</span>${b.weak.map(k => `<button data-act="stylefind" data-k="${k}" class="${on.includes(k) ? 'on' : ''}">${sty(k)}</button>`).join('')}<small>${on.length ? L('✓ 你的隊伍有打中弱點，傷害 +50%', '✓ Your team hits its weakness: +50% damage') : L('啟動其中一種，傷害 +50%。點一下找角色', 'Activate either for +50% damage. Tap to find members')}</small></div>
      <div class="seg seg4 ev-mode">${MODES.map(m => `<button class="${mode === m ? 'on' : ''}" data-act="wbmode" data-m="${m}">${MN[m][0]} ${L(MN[m][1], MN[m][2])}</button>`).join('')}</div>
      <div class="wb-go"><div><small>${L('這週最高', 'Best this week')}</small><b>${num(r.b[mode])}</b><small>${L(`${LIMIT[mode]} 回合內打出最多傷害`, `Most damage in ${LIMIT[mode]} turns`)}</small></div><button class="btn primary" data-act="wbgo">${L('挑戰', 'Fight')}</button></div>
      ${D.Teams && D.Teams.barHTML ? D.Teams.barHTML(true) : ''}
      <div class="wb-rw">${RW.map((x, i) => `<div class="${i < r.c ? 'done' : x === nx ? 'next' : ''}"><em>${x.r}</em><span>${x.p > 1 ? L(`${num(x.p)} 分`, `${num(x.p)} pts`) : L('打一場', 'Play once')}</span><i>${rw(x)}</i><u>${i < r.c ? '✓' : ''}</u></div>`).join('')}</div>
      <p class="sub">${L('四種玩法的分數可以互相比，取最高的算獎勵。不限次數，每週重置。倒下也算分。', 'Scores compare across all four modes and your best one counts for rewards. Play as often as you like; it resets weekly. Falling early still counts.')}<br>${L('下週：', 'Next week: ')}${esc(nameOf(next))}（${next.weak.map(sty).join(L('、', ', '))}）</p>`;
    return h;
  };
  let ov = null; const draw = () => { if (ov) { const s = ov.querySelector('.sheet'), t = s.scrollTop; s.innerHTML = html(); s.scrollTop = t; } };
  const shut = () => { while (UI.stack.length) UI.close(UI.stack[UI.stack.length - 1], true); };
  Object.assign(ACT, {
    weekly() { shut(); ov = UI.sheet(html(), () => { ov = null; }); },
    wbmode(d) { G().s.mode = d.m; G().save(); draw(); },
    wbgo() { if (!W.open()) return; shut(); W.enter(G().s.mode); },
    wbback() { const a = UI.cur === 'puzzle' ? ACT.phome : ACT.bhome; if (a) a(); setTimeout(() => ACT.weekly(), 80); },
    wbshare: () => share()
  });
  const fr0 = UI.fightRedraw; UI.fightRedraw = () => { if (fr0) fr0(); draw(); };
  W.resultHTML = () => { const o = W.last; if (!o) return ''; const b = BOSS[o.no], top = W.best(), nx = RW.find(x => top < x.p);
    return `<div class="ev-res wb-res"><div class="wb-pts"><img src="${img(b)}" alt=""><div><small>${esc(nameOf(b))}・${MN[o.m][0]} ${L(MN[o.m][1], MN[o.m][2])}</small><b>${num(o.pts)}<em>${L('分', 'pts')}</em></b><small>${L('傷害', 'Damage')} ${num(o.dmg)}</small></div><strong>${rankOf(o.pts)}</strong></div>
      <div class="sub">${o.neu ? L('🎉 這週新紀錄！', '🎉 New best this week!') : L(`這週最高 ${num(o.old)} 分`, `Best this week: ${num(o.old)} pts`)}${o.weak ? '・' + L('有打中弱點 +50%', 'weakness hit +50%') : '・' + L('沒打中弱點', 'weakness not hit')}</div>
      ${o.up.length ? `<div class="rew">${[o.gold ? '🪙 +' + o.gold : '', o.gems ? '💎 +' + o.gems : '', o.leaf ? '🍃 +' + o.leaf : ''].filter(Boolean).map(x => `<span class="chip">${x}</span>`).join('')}</div><div class="sub">${L(`達到 ${o.up[o.up.length - 1]} 級`, `Rank ${o.up[o.up.length - 1]} reached`)}</div>` : nx ? `<div class="sub">${L(`再 ${num(nx.p - top)} 分升到 ${nx.r} 級`, `${num(nx.p - top)} pts to rank ${nx.r}`)}</div>` : ''}
      <button class="btn sm" data-act="wbshare">📷 ${L('做成戰績圖', 'Make a score card')}</button></div>`; };

  /* ---------- 戰績圖 ---------- */
  const load = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  const cover = (c, i, x, y, w, h, ty) => { if (!i) return; const k = Math.max(w / i.width, h / i.height), sw = w / k, sh = h / k; c.drawImage(i, (i.width - sw) / 2, (i.height - sh) * ty, sw, sh, x, y, w, h); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  /* 圖會被貼到外面,所以不放角色立繪(Purenista 圖片禁止轉載),只寫角色名字 */
  W.card = async o => {
    const b = BOSS[o.no], X = 1080, Y = 1350, cv = document.createElement('canvas'); cv.width = X; cv.height = Y; const c = cv.getContext('2d'), F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', bi = await load(img(b));
    const g = c.createLinearGradient(0, 0, 0, Y); g.addColorStop(0, '#3a2568'); g.addColorStop(1, '#160d2b'); c.fillStyle = g; c.fillRect(0, 0, X, Y);
    const t = (s, x, y, z, col, al, wt) => { let k = z; do { c.font = `${wt || 700} ${k}px ${F}`; k -= 2; } while (c.measureText(s).width > X - 150 && k > 20); c.fillStyle = col || '#fff'; c.textAlign = al || 'left'; c.fillText(s, x, y); };
    t(L('夢境茶會・每週首領', 'Dream Tea Party · Weekly Boss'), X / 2, 105, 42, '#efe9ff', 'center');
    const z = 440, x0 = (X - z) / 2, y0 = 145; c.save(); c.shadowColor = '#b48cff'; c.shadowBlur = 60; c.fillStyle = '#2a1a55'; rr(c, x0, y0, z, z, 40); c.fill(); c.restore(); c.save(); rr(c, x0, y0, z, z, 40); c.clip(); c.imageSmoothingQuality = 'high'; cover(c, bi, x0, y0, z, z, .5); c.restore(); c.strokeStyle = '#d9d6ea'; c.lineWidth = 5; rr(c, x0, y0, z, z, 40); c.stroke();
    t(nameOf(b), X / 2, 660, 58, '#fff', 'center');
    t(num(o.pts), 90, 840, 150, '#fff', 'left', 900); t(L('分', 'pts'), 98, 905, 42, '#cbbfe8'); t(rankOf(o.pts), X - 90, 845, 170, '#ffe08a', 'right', 900); t(`${L(MN[o.m][1], MN[o.m][2])}・${L('傷害', 'Damage')} ${num(o.dmg)}`, X - 90, 905, 36, '#cbbfe8', 'right', 500);
    o.team.forEach((id, i) => { const w = 440, h = 92, x = 90 + (i % 2) * (w + 20), y = 950 + Math.floor(i / 2) * (h + 16); c.fillStyle = '#ffffff16'; rr(c, x, y, w, h, 20); c.fill(); c.strokeStyle = '#d9d6ea66'; c.lineWidth = 2; c.stroke(); const n = D.tr ? D.tr(D.charById[id].name) : D.charById[id].name; let k = 36; do { c.font = `700 ${k}px ${F}`; k -= 2; } while (c.measureText(n).width > w - 40 && k > 18); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(n, x + w / 2, y + 58); });
    const on = D.Style ? Object.keys(D.Style.INFO).filter(k => D.Style.active(o.team)[k]).slice(0, 3).map(sty).join('　') : ''; if (on) t(on, X / 2, 1222, 38, '#ffe9ff', 'center');
    t(L('非官方・個人非營利二創・AI使用', 'Unofficial, non-profit fan work · Uses AI') + '　' + new Date().toLocaleDateString(), X / 2, 1300, 25, '#a99cc9', 'center', 500); return cv;
  };
  let busy = false;
  async function share() {
    if (busy || !W.last) return; busy = true;
    try { const cv = await W.card(W.last), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); if (!blob) throw 0; const url = URL.createObjectURL(blob), file = typeof File === 'function' ? new File([blob], 'dream-tea-party-weekly.jpg', { type: 'image/jpeg' }) : null, can = file && navigator.canShare && navigator.canShare({ files: [file] });
      const o = UI.overlay(`<div class="dialog wb-share"><img src="${url}" alt="${L('戰績圖', 'Score card')}"><p class="sub">${L('長按圖片也可以儲存', 'You can also long-press the picture to save it')}</p><div class="row"><button class="btn" data-act="closeov">${L('關閉', 'Close')}</button><a class="btn" href="${url}" download="dream-tea-party-weekly.jpg">${L('下載', 'Save')}</a>${can ? `<button class="btn primary wb-sh">${L('分享', 'Share')}</button>` : ''}</div></div>`, 'center', () => setTimeout(() => URL.revokeObjectURL(url), 2000));
      const s = o.querySelector('.wb-sh'); if (s) s.addEventListener('click', () => { navigator.share({ files: [file] }).catch(() => {}); });
    } catch (e) { UI.toast(L('戰績圖做不出來，請再試一次', 'Could not make the picture. Please try again')); } finally { busy = false; }
  }
  const ev0 = UI.eventsHTML;
  UI.eventsHTML = () => { const b = BOSS[bossNo()], op = W.open(); return ev0().replace('</h3>', `</h3><div class="ev-card live wb-card" data-act="weekly"><img src="${img(b)}" alt=""><div class="ev-m"><b>${W.title()}</b><small>${op ? esc(nameOf(b)) + '・' + b.weak.map(sty).join(' ') : L(`通關第 ${UNLOCK} 關開放`, `Unlocks after stage ${UNLOCK}`)}</small><small class="ev-s">${op ? L(`還剩 ${W.daysLeft()} 天・最高 ${num(W.best())} 分`, `${W.daysLeft()} days left · Best ${num(W.best())} pts`) : ''}</small></div><button class="btn gold sm" data-act="weekly">${L('查看', 'View')}</button></div>`); };
  const css = document.createElement('style'); css.textContent = `
  .wb-h{margin:0 0 8px;text-align:center}.wb-top{display:flex;gap:12px;align-items:center}.wb-top img{flex:none;width:112px;height:112px;object-fit:cover;border-radius:16px;border:1px solid #d9d6ea}.wb-top b{font-size:19px}.wb-top small{display:block;margin-top:2px;color:#cbbfe8;font-size:12px}.wb-top p{margin:6px 0 0;font-size:13px;line-height:1.5}
  .wb-weak{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:10px 0;padding:9px 11px;border:1px solid #d9d6ea44;border-radius:14px;background:#00000026}.wb-weak span{font-size:13px;font-weight:700}.wb-weak small{flex:0 0 100%;color:#d8cdf0;font-size:12px}
  html body #app#app#app .wb-weak button{min-height:38px;padding:4px 12px;border:1px solid #d9d6ea88;border-radius:19px;background:#6a4aa8aa;color:#fff;font-size:13px;font-weight:700}html body #app#app#app .wb-weak button.on{background:#efeaff;color:#2a1a55}
  .wb-go{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0}.wb-go b{display:block;font-size:28px;line-height:1.15;font-variant-numeric:tabular-nums}.wb-go small{color:#cbbfe8;font-size:12px}.wb-go .btn{min-width:130px}
  .wb-rw{margin-top:12px}.wb-rw div{display:grid;grid-template-columns:36px 1fr auto 18px;align-items:center;gap:8px;padding:7px 4px;border-bottom:1px solid #d9d6ea22;font-size:14px}.wb-rw em{font-style:normal;font-weight:900;font-size:17px;color:#ffe08a}.wb-rw i,.wb-rw u{font-style:normal;text-decoration:none}.wb-rw .done{opacity:.6}.wb-rw .next{background:#ffffff14;border-radius:10px}
  .wb-pts{display:flex;align-items:center;gap:10px;text-align:left}.wb-pts img{width:64px;height:64px;border-radius:12px;object-fit:cover}.wb-pts div{flex:1;min-width:0}.wb-pts b{display:block;font-size:30px;line-height:1.1}.wb-pts em{margin-left:5px;font-style:normal;font-size:14px}.wb-pts strong{font-size:44px;color:#ffe08a}.wb-pts small{font-size:12px;color:#d8cdf0}.wb-res{margin:8px 0}
  .wb-share{text-align:center}.wb-share img{display:block;max-width:100%;max-height:62dvh;margin:0 auto;border-radius:14px}.wb-share .row{justify-content:center;flex-wrap:wrap;gap:8px}.wb-share a.btn{display:inline-flex;align-items:center;justify-content:center;text-decoration:none}.wb-card img{width:52px;height:52px;border-radius:12px;object-fit:cover}
  .fp-two{display:grid;grid-template-columns:1fr 1fr;gap:9px}`; document.head.appendChild(css);
})();
