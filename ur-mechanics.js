/* 夢境茶會 — UR 專屬機制(DC.UrMech)2026-12-29
 * 設計原則見 docs/design-principles.md:UR 的機制要改變整隊的打法,而且自動 / 轉珠 / 連線 / 點消都能用。
 *   花＆琳醬「結伴」   隊伍最前面兩位元素不同的隊友共用元素。盤面:消任一人的顏色,兩人都全力出手;自動:出手後用搭檔的元素再補一擊
 *   QQ軟糖(聖誕)「聖誕倒數」 開場和放大招後倒數,歸零時隊友的大招同時準備好(她自己不算;倒數不能被加速)
 *   珜＆甯「合唱」     這回合出手過的隊友元素越多種,追加給全體 / 隨機敵人的合唱越重;舞台期間加倍
 *   柒七「星月同調」   每回合輪到一位隊友的元素當「月光」,全隊攻擊都算那個元素,輪到的那位攻擊提高;星月追擊會把月光留在敵人身上
 * 掛法:index.html 的「應援追擊」兩處會來問 chorus / chorusA,elements.js 判斷攻擊元素時會來問 el;其他都在這裡包一層。
 * D.UR_OFF = true 可以整個關掉(測試用)。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D || !D.Battle || !D.PZ || !D.Elem) return;
  const CFG = D.UR_CFG = {
    link: { start: 3, k: { auto: 0.45, drag: 0.6, chain: 0.7, tap: 0.6 } },             // k:搭檔那一份的威力
    xmas: { start: { auto: 4, drag: 6, chain: 4, tap: 4 }, n: { auto: 3, drag: 4, chain: 3, tap: 3 } },
    chorus: { step: [0, 0, 0.5, 1.0, 1.6], stage: 2, k: { auto: 0.42, drag: 1.2, chain: 0.5, tap: 0.4 } },
    moon: { react: 0.3, up: 0.6, atk: 0.5 }
  };
  const L = (zh, en) => (D.L ? D.L(zh, en) : zh), off = () => !!D.UR_OFF;
  const idOf = u => u && (u.cid || u.id || (u.spec && (u.spec.cid || u.spec.id))), elU = u => D.Elem.charEl(idOf(u)), live = u => u && u.alive !== false;
  const units = x => x.units || x.allies, modeOf = x => (x.units ? x.style : 'auto'), who = (x, id) => units(x).find(u => idOf(u) === id && live(u));
  /* 每一場戰鬥自己的狀態;剩下幾回合都存在這裡 */
  function st(x) {
    if (x._um) return x._um;
    const has = id => units(x).some(u => idOf(u) === id), m = x._um = { link: 0, pair: null, xm: 0, stage: 0, up: 0, r: 0, set: new Set() };
    if (off()) return m;
    if (has('stardeer')) { const o = units(x).filter(u => idOf(u) !== 'stardeer'), a = o[0], b = o.find(u => elU(u) !== elU(a)) || o[1]; if (a && b) { m.pair = [a, b]; m.link = CFG.link.start; } }
    if (has('qqxmas')) m.xm = CFG.xmas.start[modeOf(x)];
    return m;
  }
  const mate = (x, u) => { const m = st(x); if (!m.pair || m.link <= 0 || !m.pair.includes(u)) return null; const o = m.pair[0] === u ? m.pair[1] : m.pair[0]; return live(o) && live(u) ? o : null; };
  /* 月光:依隊伍順序,每回合輪到一位隊友的元素 */
  const moonAt = (x, k) => { if (off() || !who(x, 'qiqi')) return null; const l = units(x).map(elU).filter(Boolean); return l.length ? l[(((x.units ? x._um ? x._um.r : 0 : Math.max(0, x.round - 1)) + (k || 0)) % l.length)] : null; };
  const M = D.UrMech = {
    CFG, st, mate, moonAt,
    /* 這次攻擊算什麼元素(elements.js 會來問):結伴補的那一擊 > 月光 > 角色自己的 */
    el: (x, u) => (off() ? null : x._umEl || moonAt(x, 0)),
    /* 反應效果加成(柒七):平常 +30%,大招期間再 +60% */
    power: x => (x && moonAt(x, 0) ? CFG.moon.react + (st(x).up > 0 ? CFG.moon.up : 0) : 0),
    /* 合唱(盤面):這一回合消過幾種「隊友的顏色」。回傳追加傷害 = 全隊攻擊 × 這個數字 */
    chorus(P, groups) {
      if (off() || !who(P, 'idolduo')) return 0; const m = st(P); if (m.setT !== m.r) { m.setT = m.r; m.set.clear(); }
      for (const g of groups) if (P.units.some(u => u.orb === g.t)) m.set.add(g.t);
      const s = CFG.chorus; return s.step[Math.min(4, m.set.size)] * s.k[P.style] * (m.stage > 0 ? s.stage : 1);
    },
    /* 合唱(自動):這一輪出手過幾種元素的隊友 */
    chorusA(b, u) {
      if (off() || !who(b, 'idolduo')) return 0; const m = st(b); if (m.setT !== b.round) { m.setT = b.round; m.set.clear(); }
      m.set.add(elU(u)); const s = CFG.chorus; return s.step[Math.min(4, m.set.size)] * s.k.auto * (m.stage > 0 ? s.stage : 1);
    }
  };
  const addLink = (x, n) => { const m = st(x); if (m.pair) m.link = Math.max(m.link, n); }, dec = m => { m.r++; for (const k of ['link', 'stage', 'up']) if (m[k] > 0) m[k]--; };
  const apply = (x, f) => { const m = st(x); if (f.k === 'umLink') addLink(x, f.turns); else if (f.k === 'umXmas') { if (m.xm <= 0) m.xm = CFG.xmas.n[modeOf(x)]; } else if (f.k === 'umStage') m.stage = Math.max(m.stage, f.turns); else if (f.k === 'umMoon') m.up = Math.max(m.up, f.turns); else return false; return true; };

  /* 月光輪到的那位隊友,這回合攻擊提高(大招留到輪到他的那回合放) */
  const lit = (x, u) => { const el = moonAt(x, 0); return el && !u.isSnap && u.side !== 'E' && elU(u) === el ? 1 + CFG.moon.atk : 1; };
  for (const C of [D.PZ.Puzzle.prototype, D.Battle.prototype]) { const a0 = C.atkOf; C.atkOf = function (u) { return a0.call(this, u) * (off() ? 1 : lit(this, u)); }; }

  /* ---------- 盤面引擎(轉珠 / 連線 / 點消) ---------- */
  const P = D.PZ.Puzzle.prototype;
  const yield0 = P.yieldOf;
  P.yieldOf = function (groups, combos) {
    const y = yield0.call(this, groups, combos), m = st(this); if (off() || !m.pair || m.link <= 0) return y;
    const wk = this.weakMul(), hit = u => groups.some(g => g.t === u.orb), base = m.pair.map(u => (hit(u) ? y.dmg[u.idx] : 0));
    m.pair.forEach((u, i) => { const o = m.pair[1 - i]; if (o.orb === u.orb) return; let add = 0;
      for (const g of groups) if (g.t === o.orb) add += this.atkOf(u) * (1 + this.cfg.sizeBonus * (g.n - 3)) * (1 + this.cfg.enhBonus * (g.enh || 0)) * y.cm * wk;
      if (add > 0) y.dmg[u.idx] = Math.max(y.dmg[u.idx], base[i] + add * CFG.link.k[this.style]); });
    return y;
  };
  /* 預估(機器人用):合唱會打全體,多消幾種隊友的顏色才划算;只看、不記進這回合 */
  const pre0 = P.preview;
  P.preview = function (path) {
    const o = pre0.call(this, path); if (!o || off() || !who(this, 'idolduo')) return o;
    const n = o.dmgBy.reduce((a, d, i) => (d > 0 ? a.add(this.units[i].orb) : a), new Set()).size;
    o.dmg += this.units.reduce((a, u) => a + this.atkOf(u), 0) * CFG.chorus.step[Math.min(4, n)] * CFG.chorus.k[this.style] * (st(this).stage > 0 ? CFG.chorus.stage : 1) * this.weakMul() * this.alive.length; return o;
  };
  const cast0 = P.cast;
  P.cast = function (i) { const ev = cast0.call(this, i); if (ev.length && !off()) { const u = this.units[i]; let any = false; for (const f of u.skill.fx) any = apply(this, f) || any; if (any) ev.push({ t: 'ur', u: i }); } return ev; };
  const end0 = P._endTurn;
  P._endTurn = function (ev, skip) {
    const m = st(this), out = end0.call(this, ev, skip); if (off() || this.result) return out; dec(m);
    if (m.xm > 0 && --m.xm === 0) { let n = 0; for (const u of this.units) if (idOf(u) !== 'qqxmas' && u.cd > 0) { u.cd = 0; n++; } ev.push({ t: 'ur', what: 'xmas', n }); ev.push(this._snapCd()); }
    return out;
  };
  const settle0 = P._settle;
  P._settle = function (ev, res, endTurn) {
    /* 星月追擊會把月光留在敵人身上:這一手打完、換敵人行動之前(下一回合換元素,一打就起反應) */
    const el = moonAt(this, 0), foes = this.enemies.slice(), out = settle0.call(this, ev, res, endTurn);
    if (el && el !== 'wind' && !this.result) for (const e of foes) if (e.alive && this.enemies.includes(e) && !e.aura && !(e.esh && e.esh.left > 0)) { e.aura = { el, turns: 2 }; out.push({ t: 'aura', e: e.idx, el }); }
    return out;
  };

  /* ---------- 自動戰鬥引擎 ---------- */
  const B = D.Battle.prototype;
  const eff0 = B.doEffect;
  B.doEffect = function (src, f, primary, ctx) { if (/^um/.test(f.k)) { if (!off() && src.side === 'A') apply(this, f); return; } return eff0.call(this, src, f, primary, ctx); };
  const dd0 = B.dealDamage;
  B.dealDamage = function (src, t, e, ctx) {
    const o = !off() && !this._umIn && src && src.side === 'A' && !src.isSnap && t && t.side === 'E' && e && e.mult > 0 && !e.fam && e.flat == null && !e.noElem ? mate(this, src) : null;
    const r = dd0.call(this, src, t, e, ctx);
    if (o && t.alive && src.alive && !this.result) { this._umIn = true; this._umEl = elU(o); try { dd0.call(this, src, t, { mult: e.mult * CFG.link.k.auto, noCrit: true }, ctx); } finally { this._umIn = false; this._umEl = null; } }
    return r;
  };
  const round0 = B.beginRound;
  B.beginRound = function () {
    const m = st(this), first = !this.round, out = round0.call(this); if (off() || this.result || first) return out; dec(m);
    if (m.xm > 0 && --m.xm === 0) { for (const a of this.allies) if (a.alive && idOf(a) !== 'qqxmas') a.energy = 100; const q = who(this, 'qqxmas') || this.allies.find(live); if (q) this.emit({ type: 'text', tgt: q.uid, text: '🎄 ' + L('聖誕倒數:大招全好了!', 'Countdown: ultimates ready!') }); }
    return out;
  };
  const chase0 = B.chaseHit;
  B.chaseHit = function (u) {
    chase0.call(this, u); const el = moonAt(this, 0); if (!el || el === 'wind' || this.result) return;
    for (const t of this.foes(u)) if (t.alive && !(t.esh && t.esh.left > 0) && !t.statuses.some(s => s.t === 'el')) t.statuses.push({ t: 'el', key: 'el_aura', el, dur: 5, val: 0, stacks: 1 });
  };

  /* ---------- 說明 ---------- */
  const pc = x => Math.round(x * 100), S = CFG.chorus.step, CK = CFG.chorus.k, ck = m => [2, 3, 4].map(i => pc(S[i] * CK[m])).join(' / ');
  const TXT = {
    stardeer: { ic: '🔗', n: ['結伴', 'Paired Up'], d: ['隊伍最前面兩位元素不同的隊友會結伴,共用元素。顏色湊不起來的角色也能放在一起。', 'The first two teammates with different elements pair up and share them, so colors that never matched can fight side by side.'],
      a: [`出手後,再用搭檔的元素補一擊(${pc(CFG.link.k.auto)}%),自己就能觸發反應`, `After each hit, strikes again with the partner's element (${pc(CFG.link.k.auto)}%), setting off reactions alone`],
      p: ['消其中一人的顏色,兩個人都會攻擊', "Clear either one's color and both attack"],
      t: [`開場 ${CFG.link.start} 回合。放大招再延續 5 回合。想換人結伴,改編隊順序就可以。`, `Lasts ${CFG.link.start} turns from the start; the ultimate renews it for 5. Change the team order to pick the pair.`] },
    qqxmas: { ic: '🎄', n: ['聖誕倒數', 'Christmas Countdown'], d: ['倒數到 0 時,隊友的大招同時準備好。趁倒數結束前先放完,馬上可以再來一輪。', "At zero, every teammate's ultimate is ready at once. Spend them before it ends, then fire a second round."],
      a: ['隊友怒氣全滿', "Teammates' energy fills up"], p: ['隊友大招冷卻歸零', "Teammates' ultimate cooldowns drop to 0"],
      t: [`開場倒數 ${CFG.xmas.start.auto} 回合,放大招後再倒數 ${CFG.xmas.n.auto} 回合(轉珠是 ${CFG.xmas.start.drag} 和 ${CFG.xmas.n.drag})。倒數不能加速,她自己不算在內。`, `Counts ${CFG.xmas.start.auto} turns from the start, then ${CFG.xmas.n.auto} after each ultimate (Puzzle: ${CFG.xmas.start.drag} and ${CFG.xmas.n.drag}). It cannot be sped up and does not refill her own.`] },
    idolduo: { ic: '♪', n: ['合唱', 'Chorus'], d: ['同一回合出手的隊友元素越多種,追加的合唱越重。四位都不同元素最強。', 'The more elements that act in one turn, the harder the chorus hits. Four different elements sing the loudest.'],
      a: [`2 / 3 / 4 種:追加該角色 ${[2, 3, 4].map(i => pc(S[i] * CK.auto)).join(' / ')}% 攻擊的傷害`, `2 / 3 / 4 elements: extra hit worth ${[2, 3, 4].map(i => pc(S[i] * CK.auto)).join(' / ')}% ATK`],
      p: [`消到 2 / 3 / 4 種隊友的顏色,對全體敵人追加全隊攻擊的 ${ck('drag')}%;連線是 ${ck('chain')}%,點消每點一次 ${ck('tap')}%`, `Clear 2 / 3 / 4 teammate colors to hit all enemies for ${ck('drag')}% of team ATK (Chain: ${ck('chain')}%, Tap: ${ck('tap')}% per tap)`],
      t: ['每回合重新計算。大招的舞台期間,合唱加倍。', 'Counted fresh each turn. Doubled while the stage is up.'] },
    qiqi: { ic: '🌙', n: ['星月同調', 'Moonlight Attunement'], d: [`每回合輪到一位隊友的元素當「月光」:全隊的攻擊都算那個元素,輪到的那位攻擊 +${pc(CFG.moon.atk)}%。看輪到誰、敵人怕什麼,挑對的回合放大招。`, `Each turn one teammate's element becomes the moonlight: every attack counts as it, and that teammate gains +${pc(CFG.moon.atk)}% ATK. Pick the right turn for each ultimate.`],
      a: ['月光依編隊順序輪流;星月追擊會把月光留在全體敵人身上', 'Moonlight follows team order; Star-Moon Chase leaves it on every enemy'], p: ['每一手結束,月光會留在全體敵人身上,下一回合換元素就能起反應', 'Each move leaves moonlight on every enemy, so next turn\'s element reacts'],
      t: [`全隊反應效果 +${pc(CFG.moon.react)}%,放大招後再 +${pc(CFG.moon.up)}%(自動 5 回合,其他 3 回合)。`, `Team reactions +${pc(CFG.moon.react)}%, and another +${pc(CFG.moon.up)}% after the ultimate (5 turns in Auto, 3 elsewhere).`] }
  };
  M.TXT = TXT;
  M.charHTML = id => { const t = TXT[id]; if (!t) return ''; return `<div class="skill um-char"><h4><span>${t.ic} ${L('專屬機制:', 'Unique mechanic: ')}${L(t.n[0], t.n[1])}</span></h4><p>${L(t.d[0], t.d[1])}</p><p><b>${L('自動', 'Auto')}</b> ${L(t.a[0], t.a[1])}</p><p><b>${L('轉珠・連線・點消', 'Puzzle · Chain · Tap')}</b> ${L(t.p[0], t.p[1])}</p><p class="sub">${L(t.t[0], t.t[1])}</p></div>`; };
  /* 盤面大招的效果文字(describeFx 不認得的就來問這裡) */
  M.fxText = f => ({ umLink: L(`結伴 ${f.turns} 回合`, `Paired Up for ${f.turns} turns`), umXmas: L(`開始聖誕倒數,${CFG.xmas.n.drag} 回合後(連線、點消 ${CFG.xmas.n.tap} 回合)隊友大招全部準備好`, `Starts the countdown: teammates' ultimates are ready in ${CFG.xmas.n.drag} turns (${CFG.xmas.n.tap} in Chain / Tap)`), umStage: L(`開啟舞台 ${f.turns} 回合,合唱加倍`, `Opens the stage for ${f.turns} turns: Chorus is doubled`), umMoon: L(`月光共鳴 ${f.turns} 回合,全隊反應效果再 +${pc(CFG.moon.up)}%`, `Moonlight resonance for ${f.turns} turns: team reactions +${pc(CFG.moon.up)}% more`) })[f.k] || '';
  /* 戰鬥中的小標籤:掛在那位 UR 的卡片上;結伴的兩位有 🔗 */
  M.chip = (x, u) => {
    if (off() || !live(u)) return ''; const m = st(x), id = idOf(u), ic = el => (D.Elem.EL[el] ? D.Elem.EL[el].icon : '');
    if (id === 'stardeer') return m.pair && m.link > 0 ? `🔗${m.link}` : ''; if (id === 'qqxmas') return m.xm > 0 ? `🎄${m.xm}` : '';
    if (id === 'idolduo') { const n = (m.setT === (x.units ? m.r : x.round) ? m.set.size : 0); return `♪${n}/4${m.stage > 0 ? '×2' : ''}`; }
    if (id === 'qiqi') { const a = moonAt(x, 0), b = moonAt(x, 1); return a ? `${ic(a)}<small>▸${ic(b)}</small>` : ''; }
    return mate(x, u) ? '🔗' : '';
  };
  if (typeof document === 'undefined') return;
  const put = (card, h) => { let e = card.querySelector(':scope>.um-chip'); if (!h) { if (e) e.remove(); return; } if (!e) { e = document.createElement('i'); e.className = 'um-chip'; card.appendChild(e); } if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  setInterval(() => {
    const UI = D.UI; if (!UI) return;
    if (UI.cur === 'puzzle') { const p = D.PuzzleUI && D.PuzzleUI._test && D.PuzzleUI._test.P; if (p) for (const u of p.units) { const c = document.querySelector(`#pz-team [data-u="${u.idx}"]`); if (c) put(c, M.chip(p, u)); } }
    else if (UI.cur === 'battle') { const b = D.BattleUI && D.BattleUI._test && D.BattleUI._test.B, l = document.querySelectorAll('#s-battle .u.ally'); if (b) b.allies.forEach((u, i) => l[i] && put(l[i], M.chip(b, u))); }
  }, 300);
  const css = document.createElement('style'); css.textContent = `.um-chip{position:absolute;z-index:7;left:50%;bottom:42px;transform:translateX(-50%);min-width:26px;padding:1px 7px;border-radius:10px;background:#2a1a55e6;color:#fff;font-style:normal;font-size:12px;font-weight:700;line-height:18px;text-align:center;white-space:nowrap;box-shadow:0 0 0 1px #fff9;pointer-events:none}#s-battle .um-chip{bottom:52px}.um-chip small{font-size:10px;opacity:.8}.um-char b{color:#ffe3a3}`; document.head.appendChild(css);
})();
