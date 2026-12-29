/* 夢境茶會 — UR 專屬機制(DC.UrMech)2026-12-29
 * 設計原則見 docs/design-principles.md:UR 的機制要改變整隊的打法,而且自動 / 轉珠 / 連線 / 點消都能用。
 *   花＆琳醬「結伴」   隊伍最前面兩位元素不同的隊友共用元素。盤面:消任一人的顏色,兩人都全力出手;自動:出手後用搭檔的元素再補一擊
 *   QQ軟糖(聖誕)「聖誕倒數」 開場和放大招後倒數,歸零時隊友的大招同時準備好(她自己不算;倒數不能被加速)
 *   珜＆甯「合唱」     這回合出手過的隊友元素越多種,追加給全體 / 隨機敵人的合唱越重;舞台期間加倍
 *   柒七「星月同調」   每回合輪到一位隊友的元素當「月光」,全隊攻擊都算那個元素,輪到的那位攻擊提高;星月追擊會把月光留在敵人身上
 *   花（男）「改寫」   敵人打過來的那一擊不會痛,打多少就補多少血(有次數)
 *   提塔「審判」      自動:把敵人身上的控制回合換成傷害;盤面:看敵人左上角的倒數,數字越大越痛,之後倒數最多留 4
 *   妍＆冉「收夢」     打倒的敵人變成夢影幫忙打,最多 3 隻(盤面的夢影帶著牠原本的元素)
 *   棉（雙人）「重現」  隊友的大招會再放一次(威力較小),聖域期間更強
 *   花（女）「免死」    致命傷不會倒,回到 30% 生命;放大招重新準備
 *   棉＆提塔子「引爆」  寫在核心引擎(detonate),這裡只有說明
 * 掛法:index.html 的「應援追擊」兩處會來問 chorus / chorusA,elements.js 判斷攻擊元素時會來問 el;其他都在這裡包一層。
 * D.UR_OFF = true 可以整個關掉(測試用)。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D || !D.Battle || !D.PZ || !D.Elem) return;
  const CFG = D.UR_CFG = {
    link: { start: 3, k: { auto: 0.45, drag: 0.6, chain: 0.7, tap: 0.6 } },             // k:搭檔那一份的威力
    xmas: { start: { auto: 4, drag: 6, chain: 4, tap: 4 }, n: { auto: 3, drag: 4, chain: 3, tap: 3 } },
    chorus: { step: [0, 0, 0.5, 1.0, 1.6], stage: 2, k: { auto: 0.42, drag: 1.2, chain: 0.5, tap: 0.4 } },
    moon: { react: 0.3, up: 0.6, atk: 0.5 },
    rewrite: { start: 1, max: 1 },
    judge: { base: 0.8, per: 0.6, cap: 8, pz: 0.5, pzCap: 9, keep: 4 },              // 自動:base + per × 控制回合;盤面:pz × 倒數
    dream: { start: 1, max: 3, k: { auto: 0.5, drag: 0.35, chain: 0.6, tap: 0.6 } },
    echo: { k: { auto: 0.3, drag: 0.5, chain: 0.4, tap: 0.35 }, up: 1.5 },
    save: { pct: 0.3 }
  };
  const L = (zh, en) => (D.L ? D.L(zh, en) : zh), off = () => !!D.UR_OFF;
  const idOf = u => u && (u.cid || u.id || (u.spec && (u.spec.cid || u.spec.id))), elU = u => D.Elem.charEl(idOf(u)), live = u => u && u.alive !== false;
  const units = x => x.units || x.allies, modeOf = x => (x.units ? x.style : 'auto'), who = (x, id) => units(x).find(u => idOf(u) === id && live(u));
  /* 每一場戰鬥自己的狀態;剩下幾回合都存在這裡 */
  function st(x) {
    if (x._um) return x._um;
    const has = id => units(x).some(u => idOf(u) === id), m = x._um = { link: 0, pair: null, xm: 0, stage: 0, up: 0, r: 0, set: new Set(), rw: 0, dreams: [], sanct: 0, save: 0, saved: 0 };
    if (off()) return m;
    if (has('stardeer')) { const o = units(x).filter(u => idOf(u) !== 'stardeer'), a = o[0], b = o.find(u => elU(u) !== elU(a)) || o[1]; if (a && b) { m.pair = [a, b]; m.link = CFG.link.start; } }
    if (has('qqxmas')) m.xm = CFG.xmas.start[modeOf(x)];
    if (has('alice')) { if (x.units) m.rw = CFG.rewrite.start; else x.allies.forEach(a => { a._rw = CFG.rewrite.start; }); }
    if (has('yanran')) for (let i = 0; i < CFG.dream.start; i++) addDream(x, m, null);
    if (has('moon')) { if (x.units) guardHp(x, m); else x.allies.forEach(a => giveSave(x, a)); }
    return m;
  }
  /* 收夢:盤面記在 dreams(元素);自動直接變成妍＆冉的使魔 */
  function addDream(x, m, el) {
    if (x.units) { m.dreams.push(el || null); if (m.dreams.length > CFG.dream.max) m.dreams.shift(); return; }
    const u = who(x, 'yanran'); if (!u) return; const own = u.familiars.filter(f => f.um); if (own.length >= CFG.dream.max) return;
    u.familiars.push({ um: true, name: '夢影' + (m.dn = (m.dn | 0) + 1), icon: '👻', kind: 'atk', dur: 9999, every: 2, t: 1, mult: CFG.dream.k.auto });
  }
  /* 免死(盤面):隊伍生命掉到 0 的那一刻改成 30%。掛在 hp 上,任何來源的傷害都算 */
  function guardHp(x, m) {
    let v = x.hp; m.save = 1;
    Object.defineProperty(x, 'hp', { configurable: true, enumerable: true, get: () => v, set: n => { if (n <= 0 && m.save > 0 && !off()) { m.save--; m.saved++; n = Math.max(1, Math.round(x.maxHp * CFG.save.pct)); } v = n; } });
  }
  /* 免死(自動):用原本的「不屈」狀態,回到 30% */
  function giveSave(x, a) { if (!a.alive) return; const o = a.statuses.find(q => q.t === 'lastStand'); if (o) { o.dur = 9999; o.val = CFG.save.pct; } else a.statuses.push({ t: 'lastStand', key: 'lastStand', val: CFG.save.pct, dur: 9999, stacks: 1, name: '月光庇佑' }); }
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
  const addLink = (x, n) => { const m = st(x); if (m.pair) m.link = Math.max(m.link, n); }, dec = m => { m.r++; for (const k of ['link', 'stage', 'up', 'sanct']) if (m[k] > 0) m[k]--; };
  /* 我們自己的大招 / 技能效果。src = 施放者,ev = 盤面事件(自動是 null)。認得就回傳 true */
  const apply = (x, f, src, ev, ctx) => {
    const m = st(x);
    switch (f.k) {
      case 'umLink': addLink(x, f.turns); break;
      case 'umXmas': if (m.xm <= 0) m.xm = CFG.xmas.n[modeOf(x)]; break;
      case 'umStage': m.stage = Math.max(m.stage, f.turns); break;
      case 'umMoon': m.up = Math.max(m.up, f.turns); break;
      case 'umSanct': m.sanct = Math.max(m.sanct, f.turns); break;
      case 'umRw': if (x.units) m.rw = Math.min(CFG.rewrite.max, m.rw + f.n); else for (const a of x.allies) if (a.alive) a._rw = Math.min(CFG.rewrite.max, (a._rw | 0) + f.n); break;
      case 'umSave': if (x.units) m.save = 1; else x.allies.forEach(a => giveSave(x, a)); break;
      case 'umDream': for (let i = 0; i < (f.n || 1); i++) addDream(x, m, null); if (x.units) strike(x, ev); else { const u = who(x, 'yanran'); if (u) for (const d of u.familiars.filter(q => q.um)) { const t = x.pickFoe(u, 'fam'); if (t && !x.result) x.dealDamage(u, t, { mult: d.mult, fam: d.icon }, { skill: false }); } } break;
      case 'umJudge': if (x.units) judgeP(x, f, src, ev); else judgeB(x, f, src, ctx); break;
      default: return false;
    }
    return true;
  };
  /* 夢影出手(盤面):每隻打一次目前的目標,帶著牠生前的元素 */
  function strike(x, ev) {
    const u = who(x, 'yanran'), m = st(x); if (!u || !m.dreams.length || x.result) return; let n = 0;
    for (const el of m.dreams.slice()) { const t = x._tgt(); if (!t) break; x._umFree = el; try { x._hit(ev, t, x.atkOf(u) * CFG.dream.k[x.style] * x.weakMul(), null); } finally { x._umFree = null; } n++; }
    if (n) ev.push({ t: 'ur', what: 'dream', n });
  }
  function judgeP(x, f, u, ev) {
    const C = CFG.judge; ev.push({ t: 'ur', what: 'judge' });
    for (const e of x.alive) { x._hit(ev, e, x.atkOf(u) * f.mult * C.pz * Math.min(C.pzCap, e.cd) * x.weakMul(), u.idx); if (e.alive && e.cd > C.keep) e.cd = C.keep; }
  }
  function judgeB(b, f, u, ctx) {
    const C = CFG.judge;
    for (const t of b.foes(u).slice()) {
      let n = 0; for (const s of t.statuses) if (s.t === 'stop' || s.t === 'sleep' || s.t === 'confuse') n += s.turns || 1; else if (s.t === 'silence' || s.t === 'slow') n += Math.max(0, s.dur / 2);
      n = Math.min(C.cap, Math.round(n)); b.emit({ type: 'text', tgt: t.uid, text: `⚖ ${L('審判', 'Verdict')} ×${n}` });
      b.dealDamage(u, t, { mult: f.mult * (C.base + C.per * n) }, ctx || { skill: true, ult: true });
      for (const s of t.statuses) if (s.turns !== undefined && s.turns > 1) s.turns = 1; else if ((s.t === 'silence' || s.t === 'slow') && s.dur > 2) s.dur = 2;   // 留 1 回合控制,隊伍才撐得住
    }
  }
  /* 重現:把大招效果縮小成 r 倍。珠子、延遲這種「幾顆 / 幾回合」四捨五入,不到 1 就不放;其他 UR 的專屬機制不會被重現 */
  const scalePz = (fx, r) => fx.map(f => {
    if (['dmgAll', 'dmgOne', 'dot', 'detonate', 'healAtk', 'umJudge'].includes(f.k)) return Object.assign({}, f, { mult: f.mult * r });
    if (['heal', 'guard', 'regen'].includes(f.k)) return Object.assign({}, f, { pct: f.pct * r });
    if (['buff', 'weak', 'chase', 'encore'].includes(f.k)) return Object.assign({}, f, { val: f.val * r });
    if (f.k === 'time') return Object.assign({}, f, { sec: f.sec * r });
    if (['delay', 'cdCut', 'convert', 'enhance', 'ignite'].includes(f.k)) { const n = Math.round(f.n * r); return n >= 1 && !(f.n === 1) ? Object.assign({}, f, { n }) : null; }
    return null;
  }).filter(Boolean);
  const FOE = /^foe/, scaleB = (fx, r) => fx.map(f => {
    if (['dmg', 'heal', 'shield', 'umJudge'].includes(f.k)) return Object.assign({}, f, f.pct ? { pct: f.pct * r } : { mult: f.mult * r });
    if (f.k === 'energy') return Object.assign({}, f, { amt: f.amt * r });
    if (f.k !== 'status' || ['lastStand', 'invuln', 'resist'].includes(f.t)) return null;
    if (FOE.test(f.to || 'foe')) return Object.assign({}, f, { pchance: (f.pchance == null ? 1 : f.pchance) * r, key: (f.key || f.t) + '_um' });
    return Object.assign({}, f, f.mult ? { mult: f.mult * r } : { val: (f.val || 0) * r }, { key: (f.key || f.t) + '_um' });
  }).filter(Boolean);
  Object.assign(M, { scalePz, scaleB });
  const echoK = x => { const u = who(x, 'bluerose'); return off() || !u ? 0 : CFG.echo.k[modeOf(x)] * (st(x).sanct > 0 ? CFG.echo.up : 1); };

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
  const own = (x, u, ev) => { let any = false; for (const f of u.skill.fx) if (!x.result) any = apply(x, f, u, ev) || any; if (any && !x.result) { x._flushReflect(ev); if (!x.result) { if (!x.alive.length) x._checkClear(ev); ev.push(x._snapCd()); ev.push({ t: 'ur', u: u.idx }); } } };
  P.cast = function (i) {
    st(this); const u = this.units[i], ev = cast0.call(this, i); if (!ev.length || off() || this._umEcho) return ev; own(this, u, ev);
    /* 重現(棉（雙人）):隊友的大招再放一次,威力 × k */
    const k = idOf(u) === 'bluerose' ? 0 : echoK(this), fx = k ? scalePz(u.skill.fx, k) : [];
    if (fx.length && !this.result && this.alive.length) {
      const sk = u.skill, cd = u.cd, bt = this._beat, sl = u.seal; u.skill = Object.assign({}, sk, { fx }); u.cd = 0; u.seal = 0; this._umEcho = true; let more = [];
      try { more = cast0.call(this, i); own(this, u, more); } finally { u.skill = sk; u.cd = cd; u.seal = sl; this._beat = bt; this._umEcho = false; }
      for (const e of more) if (e.t === 'cast') { e.echo = Math.round(k * 100); }
      ev.push(...more); ev.push(this._snapCd());
    }
    return ev;
  };
  /* 改寫(花（男）):敵人打過來的那一擊不痛,打多少補多少。回傳 -1 = 被改寫了 */
  const th0 = P._teamHit;
  P._teamHit = function (ev, dmg) {
    const m = st(this); if (off() || m.rw <= 0 || !(dmg > 0)) return th0.call(this, ev, dmg);
    m.rw--; const ov = this._ovh; this._ovh = true; try { this._heal(ev, dmg, null, true); } finally { this._ovh = ov; }   // 改寫的回復不算溢補
    ev.push({ t: 'ur', what: 'rewrite', n: dmg, left: m.rw, hp: this.hp }); return -1;
  };
  /* 收夢(妍＆冉):打倒敵人 → 多一隻夢影 */
  const hit0 = P._hit;
  P._hit = function (ev, e, amount, src, tick) { const was = e && e.alive, r = hit0.call(this, ev, e, amount, src, tick); if (was && !e.alive && !off() && who(this, 'yanran')) { addDream(this, st(this), e.el || null); ev.push({ t: 'ur', what: 'gain', e: e.idx }); } return r; };
  const end0 = P._endTurn;
  P._endTurn = function (ev, skip) {
    const m = st(this), sv = m.saved; if (!off() && !skip && !this.result) strike(this, ev);
    const out = end0.call(this, ev, skip); if (off()) return out; if (m.saved > sv) ev.push({ t: 'ur', what: 'save', hp: this.hp }); if (this.result) return out; dec(m);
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
  B.doEffect = function (src, f, primary, ctx) { if (/^um/.test(f.k)) { if (!off() && src.side === 'A') apply(this, f, src, null, ctx); return; } return eff0.call(this, src, f, primary, ctx); };
  const hurt0 = B.hurt;
  B.hurt = function (t, dmg, info) {
    if (!off() && t.side === 'A' && t._rw > 0 && t.alive && info && info.src && info.src.side === 'E' && ['hit', 'ult', 'boom'].includes(info.kind || 'hit')) {
      t._rw--; this.emit({ type: 'text', tgt: t.uid, text: '📖 ' + L('改寫', 'Rewritten') }); const ov = this._ovh; this._ovh = true; try { this.heal(t, t, dmg, { kind: 'rewrite' }); } finally { this._ovh = ov; } return 0;
    }
    const was = t.alive, r = hurt0.call(this, t, dmg, info);
    if (was && !t.alive && t.side === 'E' && !off() && who(this, 'yanran')) addDream(this, st(this), null);
    return r;
  };
  const ult0 = B.castUlt;
  B.castUlt = function (u) {
    const r = ult0.call(this, u), k = r === false || u.side !== 'A' || idOf(u) === 'bluerose' ? 0 : echoK(this); if (!k || this.result || !u.alive || !this.foes(u).length) return r;
    const fx = scaleB(u.kit.ult.fx, k); if (fx.length) { this.emit({ type: 'text', tgt: u.uid, text: `🌹 ${L('重現', 'Encore')} ${Math.round(k * 100)}%` }); this.run(u, fx, this.primaryFor(u, u.kit.ult), { skill: true, ult: true }); }
    return r;
  };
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
    alice: { ic: '📖', n: ['改寫', 'Rewrite'], d: ['敵人打過來的那一擊不會痛,打多少就補多少血。敵人越用力,你補越多,不用怕大招。', 'The next enemy hit does not hurt: it heals you for the same amount. The harder they swing, the more you heal.'],
      a: ['每位隊友各一次', 'Once for each ally'], p: ['整隊一次,會擋下最先打過來的那一擊', 'Once for the team, on the first hit that lands'],
      t: ['開場就有 1 次。用掉之後,放大招會重新準備好(不能累積)。', 'Ready from the start. Once spent, the ultimate readies it again (it does not stack).'] },
    tita: { ic: '⚖', n: ['審判', 'Verdict'], d: ['先控制、再審判:敵人被拖住越久,這一擊越痛。適合跟控場隊友一起。', 'Control first, then judge: the longer an enemy is held back, the harder it lands. Made for control teams.'],
      a: ['沉睡、定身、混亂、沉默、減速剩幾回合都換成傷害,之後留 1 回合', 'Turns left on Sleep, Stun, Confuse, Silence and Slow become damage; 1 turn stays'], p: [`敵人左上角的倒數越大越痛,打完倒數最多留 ${CFG.judge.keep}`, `The bigger the number on an enemy, the more it hurts; it is then cut to ${CFG.judge.keep} at most`],
      t: ['大招觸發。先讓隊友延遲敵人,再放提塔。', 'Triggered by the ultimate. Let teammates delay the enemy first, then cast.'] },
    yanran: { ic: '👻', n: ['收夢', 'Dream Harvest'], d: [`打倒的敵人會變成夢影幫你打,最多 ${CFG.dream.max} 隻。先清小怪,再帶著夢影打首領。`, `Defeated enemies become dream shades that fight for you, up to ${CFG.dream.max}. Clear the small ones, then bring the shades to the boss.`],
      a: [`夢影每回合追擊一次(${pc(CFG.dream.k.auto)}%)`, `Each shade strikes once a turn (${pc(CFG.dream.k.auto)}%)`], p: [`每回合結束各打一下(${pc(CFG.dream.k.drag)}%,連線、點消 ${pc(CFG.dream.k.tap)}%),還帶著牠原本的元素`, `Each strikes at the end of a turn (${pc(CFG.dream.k.drag)}%, Chain / Tap ${pc(CFG.dream.k.tap)}%) with the element it had in life`],
      t: [`開場就有 ${CFG.dream.start} 隻。放大招多 1 隻,而且全部立刻出手。`, `Starts with ${CFG.dream.start}. The ultimate adds one and makes them all strike at once.`] },
    bluerose: { ic: '🌹', n: ['重現', 'Encore Bloom'], d: ['隊友放的大招會再放一次。她強不強,看你搭誰。', "Every teammate's ultimate goes off a second time. She is as strong as the company she keeps."],
      a: [`再放一次的效果是 ${pc(CFG.echo.k.auto)}%`, `The second cast has ${pc(CFG.echo.k.auto)}% power`], p: [`轉珠 ${pc(CFG.echo.k.drag)}%、連線 ${pc(CFG.echo.k.chain)}%、點消 ${pc(CFG.echo.k.tap)}%`, `Puzzle ${pc(CFG.echo.k.drag)}%, Chain ${pc(CFG.echo.k.chain)}%, Tap ${pc(CFG.echo.k.tap)}%`],
      t: [`自己放大招後的聖域期間,重現的效果 ×${CFG.echo.up}。其他 UR 的專屬機制不會重現(審判例外)。`, `×${CFG.echo.up} during the sanctuary from her own ultimate. Other URs' unique mechanics are not repeated, except Verdict.`] },
    moon: { ic: '🕊', n: ['免死', 'Undying Moon'], d: [`受到致命傷不會倒,回到 ${pc(CFG.save.pct)}% 生命。可以放膽硬拚,不用一直補血。`, `A fatal blow leaves you at ${pc(CFG.save.pct)}% HP instead. Go all in without babysitting your health.`],
      a: ['每位隊友各一次', 'Once for each ally'], p: ['整隊一次', 'Once for the whole team'],
      t: ['開場就有。用掉之後,放大招會重新準備好。', 'Ready from the start. Once spent, the ultimate readies it again.'] },
    hanatati: { ic: '💥', n: ['引爆', 'Detonate'], d: ['把敵人身上剩下的持續傷害一次炸開。先請隊友疊滿,再由她們收尾。', 'Blows up all remaining damage over time at once. Let teammates stack it, then finish with the pair.'],
      a: ['技能引爆目標(150%),大招引爆全體(130%)', 'The skill detonates one target (150%), the ultimate everyone (130%)'], p: ['大招引爆目標(150%)和其他敵人(130%)', 'The ultimate detonates the target (150%) and the others (130%)'],
      t: ['要搭配會掛持續傷害的隊友,一個人發揮不出來。', 'Needs teammates who apply damage over time.'] },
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
  M.fxText = f => ({ umLink: L(`結伴 ${f.turns} 回合`, `Paired Up for ${f.turns} turns`), umXmas: L(`開始聖誕倒數,${CFG.xmas.n.drag} 回合後(連線、點消 ${CFG.xmas.n.tap} 回合)隊友大招全部準備好`, `Starts the countdown: teammates' ultimates are ready in ${CFG.xmas.n.drag} turns (${CFG.xmas.n.tap} in Chain / Tap)`), umSanct: L(`聖域 ${f.turns} 回合,重現的效果 ×${CFG.echo.up}`, `Sanctuary for ${f.turns} turns: Encore Bloom ×${CFG.echo.up}`), umRw: L('改寫重新準備好', 'Rewrite is ready again'), umSave: L('免死重新準備好', 'Undying Moon is ready again'), umDream: L(`多 ${f.n} 隻夢影,全部立刻出手`, `Adds ${f.n} dream shade and all strike at once`), umJudge: L(`審判:敵人倒數每 1 回合造成 ${pc(f.mult * CFG.judge.pz)}% 攻擊的傷害(最多算 ${CFG.judge.pzCap}),之後倒數最多留 ${CFG.judge.keep}`, `Verdict: deals ${pc(f.mult * CFG.judge.pz)}% ATK per number on each enemy (up to ${CFG.judge.pzCap}), then cuts it to ${CFG.judge.keep} at most`), umStage: L(`開啟舞台 ${f.turns} 回合,合唱加倍`, `Opens the stage for ${f.turns} turns: Chorus is doubled`), umMoon: L(`月光共鳴 ${f.turns} 回合,全隊反應效果再 +${pc(CFG.moon.up)}%`, `Moonlight resonance for ${f.turns} turns: team reactions +${pc(CFG.moon.up)}% more`) })[f.k] || '';
  /* 戰鬥中的小標籤:掛在那位 UR 的卡片上;結伴的兩位有 🔗 */
  M.chip = (x, u) => {
    if (off() || !live(u)) return ''; const m = st(x), id = idOf(u), ic = el => (D.Elem.EL[el] ? D.Elem.EL[el].icon : '');
    if (id === 'stardeer') return m.pair && m.link > 0 ? `🔗${m.link}` : ''; if (id === 'qqxmas') return m.xm > 0 ? `🎄${m.xm}` : '';
    if (id === 'idolduo') { const n = (m.setT === (x.units ? m.r : x.round) ? m.set.size : 0); return `♪${n}/4${m.stage > 0 ? '×2' : ''}`; }
    if (id === 'qiqi') { const a = moonAt(x, 0), b = moonAt(x, 1); return a ? `${ic(a)}<small>▸${ic(b)}</small>` : ''; }
    const add = [];
    if (id === 'alice' && x.units && m.rw > 0) add.push('📖' + m.rw); if (!x.units && u._rw > 0) add.push('📖' + u._rw);
    if (id === 'yanran') { const n = x.units ? m.dreams.length : u.familiars.filter(f => f.um).length; if (n) add.push('👻' + n); }
    if (id === 'bluerose') add.push('🌹' + Math.round(echoK(x) * 100) + '%'); if (id === 'moon' && (x.units ? m.save > 0 : u.statuses.some(q => q.t === 'lastStand'))) add.push('🕊');
    if (mate(x, u)) add.push('🔗'); return add.join(' ');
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
