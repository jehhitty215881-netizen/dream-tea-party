/* 夢境茶會 — 流派(DC.Style)2026-12-24
 *
 * 同流派的角色上場 3 位以上,就啟動該流派的效果(四種模式都有):
 *   護盾反擊 shield:護盾越厚(轉珠類:減傷越多、隊伍護盾越厚),我方傷害越高;擋下的傷害會反擊攻擊者;轉珠類另外受傷 -10%。
 *   控場處刑 ctrl  :打「被控制」的敵人更痛;被控制的敵人生命很低時直接打倒,牠打過來的傷害也比較低。
 *       被控制 = 自動戰鬥:沉睡、定身、混亂、沉默、減速;轉珠類:行動被延遲後 3 回合內,或正處於易傷。
 *   持續傷害 dot   :持續傷害 +25%;敵人倒下時,身上剩的持續傷害傳給其他敵人。
 *   直傷集火 burst :我方每打中同一個敵人一次,對牠的傷害就再高一點(疊層,換目標不會消失)。
 *   日夜切換 dusk  :全隊 4 位都是光系或暗系、兩邊都要有。白天光系強(回復也多)、夜晚暗系強;切換瞬間爆發。待越久加成越弱、爆發越強。
 *   賭運茶牌 luck  :每回合翻一張茶牌,出手前可以「再賭一次」加倍,賭輸這回合變弱;連輸累積幸運,最後必中。
 *   加速連動 haste :放技能累積節拍(自動:流派成員技能 +1、大招 +2;轉珠類:每回合 +1、成員放技能 +2),集滿全隊再打一輪。
 *   雙人合擊 duo   :雙人角色打中敵人時,搭檔補一刀;4 位都是雙人時,每隔幾回合放一次「合體大招」打全體。
 *   偷取逆轉 steal :流派成員每回合第一次打中敵人,偷走牠一個增益;沒有增益就偷攻擊力(敵人變弱、全隊變強,可以疊)。
 *   溢補 heal      :補滿後多出來的血變成傷害的比例大幅提高,有效回復也有一部分變成傷害;轉珠類還會多給隊伍護盾;4 位治療時再 ×1.5。
 * 套裝(equipment-v2-draft.js 的 STYLE_SET_DEFS)的戰鬥效果也在這裡:stShield 荊棘茶盾、stSummon 布偶劇場、stChase 星塵回聲。
 * 寫法:在 elements.js 之後包一層 Puzzle / Battle 的方法,核心引擎沒有改。D.STYLE_OFF = true 可以整個關掉(測試、量數值用)。
 * 數值全部在 CFG,改了要重新量平衡(docs/styles.md)。 */
(function () {
  'use strict';
  const D = globalThis.DC = globalThis.DC || {}; if (!D.Battle || !D.PZ || !D.PZ.Puzzle) return;
  const L = (zh, en) => (D.L ? D.L(zh, en) : zh), NEED = 3, FOUR = 1.5;
  const MEMBERS = {
    dot: ['bookstore', 'blackcat', 'hanatati', 'heartgoth', 'rosegoth', 'imp', 'selina', 'roka', 'lovesick', 'tatiduo', 'clockgoth', 'xingyu', 'qi', 'candleduo', 'tang', 'miaoyan'],
    burst: ['magician', 'nightwing', 'crimson', 'llwings', 'tynan', 'blackdog', 'umi', 'corwin', 'xiang', 'qqxmas', 'dreameater', 'tatiduo', 'tang'],
    shield: ['candy', 'moon', 'witch', 'bluerose', 'steam', 'xinai', 'yuzaip', 'wuling', 'waterduo', 'sinkmoon', 'candleduo', 'anlilith', 'miaoyan', 'blackcat', 'butterfly', 'tilsina', 'mowei', 'mermaid', 'violetring'],
    ctrl: ['dreameater', 'clockgoth', 'bookstore', 'alice', 'tita', 'yanran', 'oneira', 'selina', 'blackdog', 'corwin', 'mowei', 'lovesick', 'tatiduo', 'tang', 'bouquet', 'imp', 'nightalice', 'qi', 'wuling', 'yunqi'],
    heal: ['candy', 'moon', 'mushroom', 'witch', 'bluerose', 'mermaid', 'butterfly', 'glassbox', 'lumi', 'lunap', 'yuzaip', 'dessert', 'yunqi']
  };
  /* 日夜切換 dusk:全隊 4 位都是光系或暗系,而且兩邊都要有 */
  const SIDE = {
    day: ['candy', 'moon', 'mushroom', 'witch', 'bluerose', 'butterfly', 'petalboy', 'lumi', 'xiang', 'idolduo', 'stardeer', 'qqxmas', 'yunqi'],
    night: ['dreameater', 'clockgoth', 'bookstore', 'blackcat', 'tita', 'hanatati', 'nightwing', 'heartgoth', 'imp', 'crimson', 'llwings', 'selina', 'tynan', 'tilsina', 'roka', 'blackdog', 'nightalice', 'corwin', 'sinkmoon', 'lovesick', 'tatiduo', 'tang']
  };
  /* 賭運茶牌 luck:玩牌、碰運氣的角色(技能裡本來就有機率或隨機) */
  MEMBERS.luck = ['magician', 'alice', 'tatiduo', 'tita', 'blackdog', 'imp', 'dreameater', 'steam', 'bluebox', 'violetring', 'bouquet', 'oneira', 'xingyu', 'mermaid', 'selina', 'yunqi'];
  /* 加速連動 haste:會加速、縮短冷卻、加怒氣的角色;雙人合擊 duo:一張卡兩個人;偷取逆轉 steal:會驅散增益或降低敵人攻擊的角色 */
  MEMBERS.haste = ['candy', 'mermaid', 'yanran', 'petalboy', 'yuzaip', 'nihuai', 'waterduo', 'sugarduo', 'violetring', 'idolduo', 'stardeer', 'clockgoth', 'witch', 'steam', 'bluerose', 'bluebox', 'qqxmas', 'qiqi', 'xieduo'];
  MEMBERS.duo = ['tatiduo', 'dessert', 'wuling', 'anlilith', 'miaoyan', 'waterduo', 'sinkmoon', 'candleduo', 'sugarduo', 'bluerose', 'yanran', 'hanatati', 'idolduo', 'stardeer', 'xieduo'];
  MEMBERS.steal = ['heartgoth', 'rosegoth', 'imp', 'crimson', 'magician', 'qi', 'mowei', 'wuling', 'sinkmoon', 'anlilith', 'idolduo', 'xieduo'];
  MEMBERS.dusk = SIDE.day.concat(SIDE.night);
  const sideOf = id => SIDE.day.includes(id) ? 'day' : SIDE.night.includes(id) ? 'night' : null, duskOn = ids => ids.length >= 4 && ids.every(sideOf) && ids.some(i => sideOf(i) === 'day') && ids.some(i => sideOf(i) === 'night');
  const needOf = k => k === 'dusk' ? 4 : NEED;
  const FADE = [1, 0.7, 0.4, 0.2], CHARGE = [0.6, 1, 1.5, 2], at = (a, n) => a[Math.min(a.length - 1, n)];   // 同一邊待了幾回合:加成剩多少 / 下次切換的爆發倍率
  const CFG = D.STYLE_CFG = {
    shieldMax: 0.25,
    dot: { up: 0.25, auto: 0.6, pz: 0.6 },                                        // up = 持續傷害提高;auto / pz = 蔓延時傳幾成
    burst: { auto: [0.1, 6], drag: [0.06, 6], chain: [0.06, 6], tap: [0.06, 8] },   // 每層加多少、最多幾層
    haste: { auto: { need: 4, hit: 2.4 }, drag: { need: 4, hit: 0.35 }, chain: { need: 4, hit: 1.8 }, tap: { need: 4, hit: 2.2 } },   // need = 幾拍;hit = 追打一輪,每人自己攻擊的幾倍
    duo: { ur: 0.4, auto: { hit: 0.35, every: 4, all: 1.2 }, drag: { hit: 0.25, every: 4, all: 0.5 }, chain: { hit: 0.35, every: 4, all: 1 }, tap: { hit: 0.35, every: 4, all: 1 } },   // hit = 補刀比例(UR 再 ×ur);all = 合體大招,每人攻擊的幾倍打全體
    steal: { step: 0.04, max: 5, team: 10, got: 0.2 },                               // step = 每層偷多少攻擊;max = 同一隻最多幾層;team = 全隊最多幾層;got = 偷到增益時全隊攻擊多少(2 回合)
    luck: { win: { 1: 0.65, 2: 0.5 }, step: 0.2, joker: 0.06, bust: 0.1, atk: 0.15, guard: 0.1, heal: 0.03, hit: { auto: 0.25, drag: 0.25, chain: 0.4, tap: 0.4 } },   // win = 1 倍賭 2 倍、2 倍賭 4 倍的勝率;step = 每次賭輸加多少勝率
    dusk: { auto: { dmg: 0.6, heal: 0.5, hit: 0.8, cure: 0.1, start: 'day' }, drag: { dmg: 0.4, heal: 0.4, hit: 0.5, cure: 0.08, start: 'day' }, chain: { dmg: 0.5, heal: 0.5, hit: 0.6, cure: 0.08, start: 'day' }, tap: { dmg: 0.6, heal: 0.6, hit: 0.6, cure: 0.08, start: 'day' } },
    auto: { shield: { per: 1.6, max: 0.6, back: 2.5 }, ctrl: { cut: 0.2, dmg: 0.4, kill: 0.2, boss: 0.08 }, heal: { over: 9, real: 4 } },
    drag: { shield: { per: 0.9, max: 0.4, back: 1.6, cut: 0.1 }, ctrl: { cut: 0.35, dmg: 0.5, kill: 0.2, boss: 0.08 }, heal: { over: 0.6, real: 0.2, shield: 0.1 } },
    chain: { shield: { per: 1.2, max: 0.5, back: 2, cut: 0.1 }, ctrl: { cut: 0.25, dmg: 0.5, kill: 0.2, boss: 0.08 }, heal: { over: 4, real: 1.8, shield: 0.3 } },
    tap: { shield: { per: 1.4, max: 0.55, back: 2, cut: 0.1 }, ctrl: { cut: 0.25, dmg: 0.4, kill: 0.15, boss: 0.06 }, heal: { over: 4, real: 2, shield: 0.3 } },
    set: { shieldGive: 0.2, shieldDmg: 0.3, petPow: 0.4, petHelp: 0.25, puppet: 0.5, petDrag: 0.2, chasePow: 0.3, echo: 0.25 }
  };
  const PETS = ['bookstore', 'blackcat', 'mushroom', 'tilsina', 'umi', 'bluebox', 'tang', 'xieduo'];   // 會召喚的角色(轉珠類布偶劇場 2 件用)
  const off = () => !!(D.STYLE_OFF || D.STYLE_HIDE), idOf = u => u.id || (u.spec && u.spec.id), sb = u => (u && u.setBonuses) || {};
  const count = (ids, k) => ids.filter(id => MEMBERS[k].includes(id)).length;
  const active = ids => { const o = {}; if (!off()) for (const k in MEMBERS) { const n = count(ids, k); o[k] = k === 'dusk' ? (duskOn(ids) ? 1 : 0) : n >= 4 ? FOUR : n >= NEED ? 1 : 0; } return o; };   // 0 = 沒啟動、1 = 3 位、FOUR = 4 位(只有溢補會用到這個倍率)

  /* ---------------- 自動戰鬥 ---------------- */
  const B = D.Battle.prototype, CTRL = ['sleep', 'stop', 'confuse', 'silence', 'slow'];
  const st = b => b._style || (b._style = active(b.allies.map(idOf)));
  const wrap = (proto, k, f) => { const g = proto[k]; proto[k] = function (...a) { return f.call(this, (...x) => g.apply(this, x), ...a); }; };
  const locked = t => t.statuses.some(s => CTRL.includes(s.t));

  wrap(B, 'spawnWave', function (run) {
    run(); if (this.waveIdx !== 0 || off()) return;
    const seen = this.allies; for (const u of seen) if (sb(u).stSummon4) u.familiars.push({ name: '茶會布偶', icon: '🧸', kind: 'atk', dur: 1e9, every: 2, t: 1, mult: CFG.set.puppet * (sb(u).stSummon2 ? 1 + CFG.set.petPow : 1) });
  });
  wrap(B, 'doEffect', function (run, src, e, primary, ctx) {
    if (!off() && src && src.side === 'A') {
      const s = sb(src);
      if (e.k === 'shield' && s.stShield2) e = Object.assign({}, e, { mult: e.mult * (1 + CFG.set.shieldGive) });
      else if (e.k === 'familiar' && s.stSummon2) e = Object.assign({}, e, { mult: e.mult * (1 + CFG.set.petPow) });
    }
    return run(src, e, primary, ctx);
  });
  wrap(B, 'dealDamage', function (run, src, t, e, ctx) {
    if (off() || !src || !t || src.side !== 'A' || src.isSnap || !e || e.style) return run(src, t, e, ctx);
    const S = st(this), C = CFG.auto, s = sb(src); let k = 1;
    const sh = src.alive ? this.sum0(src, 'shield') : 0;
    if (S.shield && sh > 0) k += Math.min(C.shield.max, sh / src.maxHp * C.shield.per);
    if (s.stShield4 && sh > 0) k += CFG.set.shieldDmg;
    if (S.ctrl && locked(t)) k += C.ctrl.dmg;
    if (S.dusk && this._ph && sideOf(idOf(src)) === this._ph.s) k += CFG.dusk.auto.dmg * at(FADE, this._ph.n);
    if (s.stChase2 && (e.fam === '♪' || e.fam === '✦')) k += CFG.set.chasePow;
    if (S.burst && !e.fam) { k += CFG.burst.auto[0] * (t._foc | 0); t._foc = Math.min(CFG.burst.auto[1], (t._foc | 0) + 1); }
    const dealt = run(src, t, k > 1 ? Object.assign({}, e, { mult: (e.mult || 1) * k }) : e, ctx);
    if (S.ctrl && t.alive && dealt > 0 && locked(t) && !this.barrierUp(t) && !(t.esh && t.esh.left > 0) && t.hp <= t.maxHp * (t.spec && t.spec.boss ? C.ctrl.boss : C.ctrl.kill)) {
      this.emit({ type: 'text', tgt: t.uid, text: '⚔ ' + L('處刑', 'Executed') }); this.hurt(t, t.hp + this.sum0(t, 'shield') + 1, { src, kind: 'execute' });
    }
    return dealt;
  });
  /* 擋下的傷害反擊攻擊者(持續傷害、反彈不算);打在敵人的盾上沒有效果 */
  wrap(B, 'hurt', function (run, t, dmg, info) {
    const on = !off() && t && t.side === 'A' && t.alive && info && info.src && info.src.side === 'E' && info.kind !== 'dot' && info.kind !== 'reflect' && st(this).shield;
    if (!off() && t && t.side === 'A' && info && info.src && info.src.side === 'E' && st(this).ctrl && locked(info.src)) dmg *= 1 - CFG.auto.ctrl.cut;
    if (!off() && t && t.side === 'E' && info && info.kind === 'dot' && st(this).dot) dmg *= 1 + CFG.dot.up;
    const sp = !off() && t && t.side === 'E' && t.alive && st(this).dot ? t.statuses.filter(s => (s.t === 'dot' || s.t === 'curse') && s.dur > 0).map(s => Object.assign({}, s)) : null;
    const before = on ? this.sum0(t, 'shield') : 0, r = run(t, dmg, info);
    if (sp && sp.length && !t.alive && !this.result) { const fs = this.enemies.filter(x => x.alive); for (const f of fs) for (const s of sp) { const key = s.key + ':sp', o = f.statuses.find(x => x.key === key), v = s.val * CFG.dot.auto; if (o) { o.val = Math.max(o.val, v); o.dur = Math.max(o.dur, s.dur); } else f.statuses.push(Object.assign({}, s, { key, val: v })); } if (fs.length) this.emit({ type: 'text', tgt: fs[0].uid, text: '🔥 ' + L('蔓延', 'Spread') }); }
    if (on && before > 0 && !this.result) {
      const got = before - this.sum0(t, 'shield'), foe = info.src, at = t.alive ? this.atkOf(t) : 0;
      if (got > 0 && foe.alive && at > 0 && !this.barrierUp(foe) && !this._ctr) {
        this._ctr = true; try { this.dealDamage(t, foe, { mult: got * CFG.auto.shield.back / at, noCrit: true, noElem: true, true: true, fam: '🛡', style: true }); } finally { this._ctr = false; }
      }
    }
    return r;
  });
  wrap(B, 'heal', function (run, src, t, amt, info) {
    if (!off() && src && src.side === 'A' && this._ph && this._ph.s === 'day' && !(info && (info.kind === 'leech' || info.kind === 'dawn'))) amt *= 1 + CFG.dusk.auto.heal * at(FADE, this._ph.n);
    if (off() || !src || src.side !== 'A' || !t || t.side !== 'A' || !st(this).heal || (info && info.kind === 'leech')) return run(src, t, amt, info);
    const C = CFG.auto.heal, n = st(this).heal, g = D.CFG, o = g.autoOverHeal; let real;
    g.autoOverHeal = 0; try { real = run(src, t, amt, info); } finally { g.autoOverHeal = o; }
    /* 溢補傷害:挑沒被盾完全擋住的方式打(物盾 → 當技能、法盾 → 當追擊),只會治療的隊伍才不會卡在盾前面 */
    const over = Math.max(0, (this._lastHeal || 0) - Math.max(0, real)), dmg = (over * C.over + Math.max(0, real) * C.real) * n;
    if (dmg > 0 && src.alive && !this._hs && !this.result) {
      const foe = this.foes(src).sort((a, b) => a.hp - b.hp)[0], at = this.atkOf(src), phys = foe && this.barrierUp(foe) && foe.barrier.k === 'phys';
      if (foe && at > 0) { this._hs = true; try { this.dealDamage(src, foe, Object.assign({ mult: dmg / at, noCrit: true, noElem: true, style: true }, phys ? {} : { fam: '💖' }), { skill: phys }); } finally { this._hs = false; } }
    }
    return real;
  });
  /* 日夜切換(自動):光系放大招 → 白天、暗系放大招 → 夜晚,所以手動時「先放誰的大招」就是抉擇 */
  const duskB = (b, s) => {
    const p = b._ph, C = CFG.dusk.auto, pw = at(CHARGE, p.n); if (p.s === s) return; p.s = s; p.n = 0;
    b.emit({ type: 'phase', to: s, power: pw });
    if (s === 'night') { for (const a of b.friends(b.allies.find(u => u.alive)).filter(u => sideOf(idOf(u)) === 'night')) for (const t of b.foes(a).slice()) if (t.alive && !b.result) b.dealDamage(a, t, { mult: C.hit * pw, noCrit: true, noElem: true, fam: '🌙' }, { skill: false }); }
    else for (const a of b.allies) if (a.alive) b.heal(a, a, a.maxHp * C.cure * pw, { kind: 'dawn' });
  };
  wrap(B, 'beginRound', function (run) { if (!off() && st(this).dusk) { if (!this._ph) this._ph = { s: CFG.dusk.auto.start, n: 0 }; else this._ph.n++; } return run(); });
  wrap(B, 'castUlt', function (run, u) { if (!off() && u.side === 'A' && this._ph && this.ultReady(u)) { const s = sideOf(idOf(u)); if (s) duskB(this, s); if (this.result || !this.foes(u).length) return false; } return run(u); });
  wrap(B, 'encoreHit', function (run, u) {
    run(u); if (off() || !u || !u.alive || this.result || !sb(u).stChase4 || this.has(u, 'confuse')) return;
    const t = this.pickFoe(u, 'fam'); if (t) this.dealDamage(u, t, { mult: CFG.set.echo, fam: '✧' }, { skill: false });
  });

  /* ---------------- 轉珠 / 連線 / 點消 ---------------- */
  const P = D.PZ.Puzzle.prototype, ps = p => p._styleOn || (p._styleOn = active(p.units.map(idOf))), pc = p => CFG[p.style] || CFG.drag;
  const slowed = (p, e) => p.turn - (e.dlyT == null ? -9 : e.dlyT) <= 3 || p.buffs.some(b => b.k === 'weak');
  const cover = p => Math.min(1, 1 - Math.max(0, 1 - p.buffs.filter(b => b.k === 'guard').reduce((a, b) => a + b.pct, 0))) + (p.gshield || 0) / Math.max(1, p.maxHp);

  wrap(P, '_spawn', function (run, i) {
    run(i); if (i === 0 && !off() && ps(this).dusk) this._ph = { s: CFG.dusk[this.style].start, n: 0, t: -1 };
    if (i === 0 && !off() && ps(this).heal) { this.cfg.overHeal = this.cfg.chainOverHeal = pc(this).heal.over * ps(this).heal; }
  });
  wrap(P, '_hit', function (run, ev, e, amount, src, tick) {
    if (off() || !e || !e.alive || !(amount > 0)) return run(ev, e, amount, src, tick);
    const S = ps(this), C = pc(this), u = src != null && src >= 0 ? this.units[src] : null; let k = 1;
    if (!tick && !this._elemInner) {
      if (S.shield && u) k += Math.min(C.shield.max, cover(this) * C.shield.per);
      if (u && sb(u).stShield4 && cover(this) > 0) k += CFG.set.shieldDmg;
      if (S.ctrl && slowed(this, e)) k += C.ctrl.dmg;
      if (S.burst && u) { const [a, m] = CFG.burst[this.style]; k += a * (e._foc | 0); e._foc = Math.min(m, (e._foc | 0) + 1); }
      if (u && this._ph && sideOf(idOf(u)) === this._ph.s) k += CFG.dusk[this.style].dmg * at(FADE, this._ph.n);
    }
    const rf = this._ovh || this._hs || this._ctr ? e.reflect : null; if (rf) e.reflect = null;   // 溢補、反擊的傷害不會被敵人反彈
    const ok0 = this._okMap, free = S.heal && (this._ovh || this._hs) && e.shield && this.style !== 'drag'; if (free) this._okMap = { [e.idx]: true };   // 溢補流派:連線 / 點消的溢補傷害穿過珠子盾(轉珠要照規則破盾)
    const sp = S.dot && e.dots && e.dots.length ? e.dots.map(d => Object.assign({}, d)) : null;
    const r = run(ev, e, amount * k, src, tick); if (sp && !e.alive) { const ot = this.alive; ot.forEach(o => sp.forEach(d => { if (d.turns > 0) o.dots.push(Object.assign({}, d, { dmg: Math.max(1, Math.round(d.dmg * CFG.dot.pz)) })); })); if (ot.length) ev.push({ t: 'spread' }); }
    if (rf && e.alive) e.reflect = rf; if (free) this._okMap = ok0;
    if (S.ctrl && e.alive && r > 0 && slowed(this, e) && !(e.esh && e.esh.left > 0) && !this._exe && e.hp <= e.maxHp * (e.boss ? C.ctrl.boss : C.ctrl.kill)) {
      this._exe = true; try { ev.push({ t: 'execute', e: e.idx }); const ok = this._okMap; this._okMap = Object.assign({}, ok, { [e.idx]: true }); const ar = e.armor, ab = e.absorb; e.armor = null; e.absorb = null; run(ev, e, e.hp + 1, null, true); if (e.alive) { e.armor = ar; e.absorb = ab; } this._okMap = ok; } finally { this._exe = false; }
    }
    return r;
  });
  wrap(P, '_teamHit', function (run, ev, dmg) {
    const e = this._actor; if (!off() && e && ps(this).ctrl && slowed(this, e)) dmg = Math.round(dmg * (1 - pc(this).ctrl.cut));
    if (!off() && e && ps(this).shield) dmg = Math.round(dmg * (1 - pc(this).shield.cut));
    const left = run(ev, dmg);
    if (off() || !ps(this).shield || !e || !e.alive || this.hp <= 0 || !(dmg > 0)) return left;
    const gm = this.guardMul(), cut = gm > 0 ? dmg / gm - dmg : 0, back = Math.round((cut + Math.max(0, dmg - left)) * pc(this).shield.back);
    if (back > 0) { ev.push({ t: 'counter', e: e.idx, dmg: back }); if (this.style !== 'drag') this._okMap = { [e.idx]: true }; this._ctr = true; try { this._hit(ev, e, back, null, true); } finally { this._ctr = false; this._okMap = null; } }
    return left;
  });
  /* 日夜切換(轉珠類):消的月光金珠比夜幕暗珠多 → 白天,相反 → 夜晚。index.html 的 _settle 在攻擊之前呼叫。一回合只會有一次切換爆發 */
  P._afterClear = function (ev, groups) {
    const p = this._ph; if (off() || !p || this.result) return;
    const n = t => groups.reduce((a, g) => a + (g.t === t ? g.n : 0), 0), d = n(2) - n(4), s = d > 0 ? 'day' : d < 0 ? 'night' : p.s; if (s === p.s) return;
    const C = CFG.dusk[this.style], burst = p.t !== this.turn, pw = burst ? at(CHARGE, p.n) : 0; p.s = s; p.n = 0; p.t = this.turn;
    ev.push({ t: 'phase', to: s, power: pw }); if (!burst) return;
    if (s === 'night') { const dmg = this.units.reduce((a, u) => a + (sideOf(idOf(u)) === 'night' ? this.atkOf(u) : 0), 0) * C.hit * pw * this.weakMul(); for (const e of this.alive.slice()) this._hit(ev, e, dmg, null, true); }
    else { this._dawn = true; try { this._heal(ev, this.maxHp * C.cure * pw, null); } finally { this._dawn = false; } }
  };
  wrap(P, '_heal', function (run, ev, amount, src, keep) {
    if (!off() && this._ph && this._ph.s === 'day' && !this._dawn) amount *= 1 + CFG.dusk[this.style].heal * at(FADE, this._ph.n);
    if (off() || !ps(this).heal) return run(ev, amount, src, keep);
    const h0 = this.hp, r = run(ev, amount, src, keep), real = Math.max(0, this.hp - h0), over = Math.round(amount) - (Math.min(this.maxHp, h0 + Math.round(amount)) - h0);
    const add = Math.round(Math.min(this.maxHp * CFG.shieldMax - this.gshield, over * pc(this).heal.shield));   // 多出來的血也有一部分變成隊伍護盾
    if (add > 0 && !this.result) { this.gshield += add; ev.push({ t: 'gshield', gain: add, left: Math.round(this.gshield) }); }
    if (real > 0 && !this._hs && !this.result) { const t = this._tgt(); if (t && t.alive) { this._hs = true; try { this._hit(ev, t, real * ps(this).heal * pc(this).heal.real, src != null && src >= 0 ? src : null, true); } finally { this._hs = false; } } }
    return r;
  });
  wrap(P, '_modeSetMul', function (run, u, e, combos, groups) { return run(u, e, combos, groups) * (!off() && sb(u).stChase4 ? 1 + CFG.set.echo : 1); });   // 星塵回聲 4 件:每次出手多追一下
  wrap(P, '_settle', function (run, ev, res, endTurn) {   // 星塵回聲 2 件:追擊類(星月追擊、應援追擊)威力,依穿的人占全隊攻擊的比例提高
    const own = off() ? 0 : this.units.reduce((a, u) => a + (sb(u).stChase2 ? this.atkOf(u) : 0), 0); if (!own) return run(ev, res, endTurn);
    const k = 1 + CFG.set.chasePow * own / Math.max(1, this.units.reduce((a, u) => a + this.atkOf(u), 0)), c0 = this.chase, bs = this.buffs.filter(b => b.k === 'chase' || b.k === 'encore').map(b => [b, b.val]);
    this.chase *= k; bs.forEach(([b, v]) => { b.val = v * k; }); try { return run(ev, res, endTurn); } finally { this.chase = c0; bs.forEach(([b, v]) => { b.val = v; }); }
  });
  wrap(P, '_endTurn', function (run, ev, skip) { const r = run(ev, skip), p = this._ph; if (p && !off() && p.t !== this.turn - 1) p.n++; return r; });   // 日夜:這回合沒切換 → 又待久了一點
  wrap(P, '_endTurn', function (run, ev, skip) {   // 布偶劇場:回合結束前,布偶 / 召喚物幫忙打一下
    if (!off() && !skip && !this.result) for (const u of this.units) {
      const s = sb(u), k = (this.style === 'drag' ? CFG.set.petDrag : 1) * ((s.stSummon4 ? CFG.set.puppet : 0) + (s.stSummon2 && PETS.includes(idOf(u)) ? CFG.set.petHelp : 0)), t = k > 0 && this._tgt();
      if (t && t.alive) { ev.push({ t: 'puppet', u: u.idx }); this._hit(ev, t, this.atkOf(u) * k * this.weakMul(), u.idx, true); }
    }
    return run(ev, skip);
  });
  wrap(P, 'cast', function (run, i) {   // 荊棘茶盾 2 件:自己技能的減傷更多
    const u = this.units[i]; if (off() || !u || !sb(u).stShield2) return run(i);
const old = new Set(this.buffs), out = run(i); this.buffs.forEach(b => { if (!old.has(b) && b.k === 'guard' && !b.tag && b.pct < 1) b.pct = Math.min(0.9, b.pct * (1 + CFG.set.shieldGive)); }); return out;
  });

  const of = id => Object.keys(MEMBERS).filter(k => MEMBERS[k].includes(id));
  /* ---------------- 賭運茶牌 ---------------- */
  const LK = CFG.luck, SUITS = ['spade', 'heart', 'diamond', 'club'];
  const lkDraw = (eng, r) => { const k = eng._lk || (eng._lk = { luck: 0 }); k.lv = 1; k.st = 'open'; k.ask = true; k.suit = r() < LK.joker ? 'joker' : SUITS[Math.min(3, Math.floor(r() * 4))]; return k; };
  const lkChance = k => k.lv >= 4 ? 0 : Math.min(1, LK.win[k.lv] + k.luck * LK.step);
  const lkGamble = (eng, r) => { const k = eng._lk; if (!k || k.st !== 'open' || k.lv >= 4) return null; const win = r() < lkChance(k); if (win) { k.lv *= 2; k.luck = 0; } else { k.st = 'bust'; k.luck = Math.min(3, k.luck + 1); } return win; };
  const has = (k, s) => k.suit === s || k.suit === 'joker', POL = ['safe', 'smart', 'allin'];
  const luckPol = b => b.luckPol || (D.Game && D.Game.s && POL.includes(D.Game.s.luckPol) ? D.Game.s.luckPol : 'smart');

  /* 自動戰鬥:每回合開始翻牌,照「賭法」決定(穩健 = 不賭、看情況 = 勝率 6 成以上才賭、梭哈 = 一路賭到 4 倍) */
  wrap(B, 'beginRound', function (run) {
    const out = run(); if (off() || this.result || !st(this).luck || !this.queue.length) return out;
    const r = () => this.rng(), k = lkDraw(this, r), pol = luckPol(this); while (k.st === 'open' && k.lv < 4 && (pol === 'allin' || pol === 'smart' && lkChance(k) >= 0.6)) lkGamble(this, r);
    const al = this.allies.filter(a => a.alive), v = k.lv, put = (a, x) => { a.statuses = a.statuses.filter(s => s.key !== x.key); a.statuses.push(Object.assign({ dur: 2, stacks: 1, src: a.uid }, x)); };
    this.emit({ type: 'luck', suit: k.suit, lv: v, bust: k.st === 'bust' });
    if (k.st === 'bust') { for (const a of al) put(a, { t: 'atkdown', key: 'luck_bust', val: LK.bust, name: '賭運茶牌' }); k.st = 'lost'; return out; }
    k.st = 'done';
    if (has(k, 'spade')) for (const a of al) put(a, { t: 'atkup', key: 'luck_atk', val: LK.atk * v, name: '賭運茶牌' });
    if (has(k, 'heart')) for (const a of al) { this.heal(a, a, a.maxHp * LK.heal * v, { kind: 'dawn' }); put(a, { t: 'dmgdown', key: 'luck_guard', val: LK.guard * v, name: '賭運茶牌' }); }
    if (has(k, 'diamond')) for (const a of al.slice().sort((x, y) => y.cdT - x.cdT).slice(0, v)) { a.cdT = Math.max(0, a.cdT - 2); this.gainEnergy(a, 10); }
    if (has(k, 'club')) { const a = al.slice().sort((x, y) => this.atkOf(y) - this.atkOf(x))[0]; for (const t of this.foes(a).slice()) if (t.alive && !this.result) this.dealDamage(a, t, { mult: LK.hit.auto * v * 2, noCrit: true, noElem: true, fam: '♣' }, { skill: false }); if (this.checkEnd()) return out; }
    return out;
  });

  wrap(P, 'cast', function (run, i) {   // 持續傷害流派:技能掛上的持續傷害 +25%
    if (off() || !ps(this).dot) return run(i); const old = new Set(this.enemies.flatMap(e => e.dots || [])), r = run(i);
    for (const e of this.enemies) for (const d of e.dots || []) if (!old.has(d) && !d.el) d.dmg = Math.round(d.dmg * (1 + CFG.dot.up)); return r;
  });
  /* 轉珠類:回合一開始翻牌;第一次出手(或放大招)時牌才生效,在那之前都可以再賭 */
  P.luckInfo = function () { const k = this._lk; return k && !off() ? { suit: k.suit, lv: k.lv, st: k.st, luck: k.luck, chance: lkChance(k), can: k.st === 'open' && k.lv < 4 && !this.result && !(this._acc && this._acc.length) } : null; };
  P.gamble = function () { const i = this.luckInfo(); return i && i.can ? lkGamble(this, () => this.rng.next()) : null; };
  P._useCard = function (ev) {
    const k = this._lk; if (off() || !k || this.result || !(k.st === 'open' || k.st === 'bust')) return;
    const v = k.lv, bust = k.st === 'bust'; k.st = bust ? 'lost' : 'done'; ev.push({ t: 'luck', what: 'use', suit: k.suit, lv: v, bust });
    if (bust) { this.buffs.push({ k: 'atk', who: 'team', val: -LK.bust, turns: 1, tag: 'luck' }); return; }
    if (has(k, 'spade')) this.buffs.push({ k: 'atk', who: 'team', val: LK.atk * v, turns: 1, tag: 'luck' });
    if (has(k, 'heart')) { this.buffs.push({ k: 'guard', pct: LK.guard * v, turns: 1, tag: 'luck' }); this._heal(ev, this.maxHp * LK.heal * v, null); }
    if (has(k, 'diamond')) this.units.filter(u => u.cd > 0).sort((a, b) => b.cd - a.cd).slice(0, v).forEach(u => { u.cd--; });
    if (has(k, 'club')) { const d = this.units.reduce((a, u) => a + this.atkOf(u), 0) * LK.hit[this.style] * v * this.weakMul(); for (const e of this.alive.slice()) this._hit(ev, e, d, null, true); }
  };
  wrap(P, '_spawn', function (run, i) { run(i); if (i === 0 && !off() && ps(this).luck) lkDraw(this, () => this.rng.next()); });
  wrap(P, '_settle', function (run, ev, res, endTurn) { this._useCard(ev); return run(ev, res, endTurn); });
  wrap(P, 'cast', function (run, i) { if (!this._lk || !this.canCast(i)) return run(i); const pre = []; this._useCard(pre); return pre.concat(run(i)); });
  wrap(P, '_endTurn', function (run, ev, skip) { const r = run(ev, skip); if (this._lk && !this.result && !off()) { lkDraw(this, () => this.rng.next()); ev.push({ t: 'luck', what: 'draw', suit: this._lk.suit, lv: 1 }); } return r; });

  /* ---------------- 加速連動 ---------------- */
  const isM = (u, k) => MEMBERS[k].includes(idOf(u)), urK = u => { const c = D.charById && D.charById[idOf(u)]; return c && D.rarOf && D.rarOf(c) === 'UR' ? CFG.duo.ur : 1; };
  const beatB = (b, u, n) => {
    if (off() || u.side !== 'A' || !st(b).haste || !isM(u, 'haste') || b.result) return; const C = CFG.haste.auto; b._beat = (b._beat | 0) + n;
    if (b._beat < C.need) return; b._beat -= C.need; b.emit({ type: 'rush' });
    for (const a of b.allies) { if (!a.alive || b.result || b.has(a, 'sleep') || b.has(a, 'stop') || b.has(a, 'confuse')) continue; const t = b.pickFoe(a, 'fam'); if (t && t.alive) b.dealDamage(a, t, { mult: C.hit * (st(b).haste > 1 ? 1.25 : 1), noCrit: true, fam: '⚡', style: true }, { skill: false }); }
  };
  wrap(B, 'castSkill', function (run, u) { const r = run(u); beatB(this, u, 1); return r; });
  wrap(B, 'castUlt', function (run, u) { const r = run(u); if (r !== false) beatB(this, u, 2); return r; });
  wrap(P, 'cast', function (run, i) { const u = this.units[i], ok = !off() && u && ps(this).haste && isM(u, 'haste') && this.canCast(i), r = run(i); if (ok) this._beat = (this._beat | 0) + 2; return r; });
  /* ---------------- 雙人合擊 ---------------- */
  wrap(B, 'dealDamage', function (run, src, t, e, ctx) {
    const r = run(src, t, e, ctx); if (off() || !src || src.side !== 'A' || src.isSnap || !e || e.fam || e.style || !(r > 0) || !t.alive || this.result) return r;
    const S = st(this);
    if (S.duo && isM(src, 'duo')) this.dealDamage(src, t, { mult: (e.mult || 1) * CFG.duo.auto.hit * urK(src), noCrit: true, noElem: true, fam: '👯', style: true }, { skill: false });
    if (S.steal && t.alive && t.side === 'E' && isM(src, 'steal') && src._stR !== this.round) { src._stR = this.round; stealB(this, src, t); }
    return r;
  });
  wrap(B, 'beginRound', function (run) {
    const out = run(), C = CFG.duo.auto; if (off() || this.result || st(this).duo !== FOUR || !this.queue.length || this.round % C.every !== 0) return out;
    this.emit({ type: 'union' });
    for (const a of this.allies) for (const t of this.foes(a).slice()) if (a.alive && t.alive && !this.result) this.dealDamage(a, t, { mult: C.all * urK(a), noCrit: true, noElem: true, fam: '💞', style: true }, { skill: false });
    this.checkEnd(); return out;
  });
  /* ---------------- 偷取逆轉 ---------------- */
  const STOLEN = ['reflect', 'absorb', 'atkup', 'defup', 'critup', 'skillup', 'hasteup', 'spdUp', 'dmgdown', 'evade', 'hot', 'resist'];
  const stealB = (b, u, t) => {
    const C = CFG.steal, put = (a, x) => { a.statuses = a.statuses.filter(s => s.key !== x.key); a.statuses.push(Object.assign({ stacks: 1, src: u.uid, name: '偷取逆轉' }, x)); }, al = b.allies.filter(a => a.alive);
    const s = STOLEN.map(k => t.statuses.find(x => x.t === k && x.key !== 'warm')).find(Boolean);
    if (s) { t.statuses = t.statuses.filter(x => x !== s); for (const a of al) put(a, { t: 'atkup', key: 'steal_got', val: C.got, dur: 4 }); b.emit({ type: 'text', tgt: t.uid, text: '🗝 ' + L('偷走增益', 'Buff stolen') }); return; }
    if ((t._stl | 0) >= C.max) return; t._stl = (t._stl | 0) + 1; b._stl = Math.min(C.team, (b._stl | 0) + 1);
    put(t, { t: 'atkdown', key: 'steal_dn', val: C.step * t._stl, dur: 1e9 }); for (const a of al) put(a, { t: 'atkup', key: 'steal_up', val: C.step * b._stl, dur: 1e9 });
    b.emit({ type: 'text', tgt: t.uid, text: '🗝 ' + L('偷攻擊', 'ATK stolen') + ' ×' + t._stl });
  };
  const stealP = (p, ev, i, e) => {
    const C = CFG.steal, w = e.reflect ? 'reflect' : e.absorb ? 'absorb' : e.armor ? 'armor' : e.atk0 && e.atk > e.atk0 * (1 - C.step) ** (e._stl | 0) * 1.02 ? 'rage' : null, tag = (k, val, turns) => { p.buffs = p.buffs.filter(b => b.tag !== k); p.buffs.push({ k: 'atk', who: 'team', val, turns, tag: k }); };
    if (w) { if (w === 'rage') { e.atk = Math.round(e.atk0 * (1 - C.step) ** (e._stl | 0)); e.rageN = 0; } else e[w] = null; if (w === 'armor') ev.push({ t: 'earmor', e: e.idx, on: false }); tag('stealgot', C.got, 2); ev.push({ t: 'steal', e: e.idx, u: i, what: w }); return; }
    if ((e._stl | 0) >= C.max) return; e._stl = (e._stl | 0) + 1; e.atk = Math.max(1, Math.round(e.atk * (1 - C.step))); p._stl = Math.min(C.team, (p._stl | 0) + 1);
    tag('steal', C.step * p._stl, 99); ev.push({ t: 'steal', e: e.idx, u: i, what: 'atk', n: e._stl });
  };
  wrap(P, '_spawn', function (run, i) { run(i); if (!off() && ps(this).steal) for (const e of this.enemies) e.atk0 = e.atk; });
  wrap(P, '_hit', function (run, ev, e, amount, src, tick) {
    const u = !tick && !off() && !this._elemInner && src != null && src >= 0 ? this.units[src] : null, r = run(ev, e, amount, src, tick); if (!u || !(r > 0) || !e.alive) return r;
    const S = ps(this);
    if (S.duo && isM(u, 'duo') && !this._pair) { const rf = e.reflect; e.reflect = null; this._pair = true; try { run(ev, e, amount * CFG.duo[this.style].hit * urK(u), src, true); } finally { this._pair = false; if (e.alive) e.reflect = rf; } }
    if (S.steal && e.alive && isM(u, 'steal') && u._stT !== this.turn) { u._stT = this.turn; stealP(this, ev, src, e); }
    return r;
  });
  wrap(P, '_endTurn', function (run, ev, skip) {   // 回合結束前:節拍集滿 → 追打一輪;4 位雙人 → 合體大招
    if (!off() && !skip && !this.result) {
      const S = ps(this), H = CFG.haste[this.style], U = CFG.duo[this.style], w = this.weakMul();
      if (S.haste) { this._beat = (this._beat | 0) + 1; if (this._beat >= H.need) { this._beat -= H.need; ev.push({ t: 'rush' }); for (const u of this.units) { const t = this._tgt(); if (t && t.alive) this._hit(ev, t, this.atkOf(u) * H.hit * (S.haste > 1 ? 1.25 : 1) * w, u.idx, true); } } }
      if (S.duo === FOUR) { this._uni = (this._uni | 0) + 1; if (this._uni >= U.every && this.alive.length) { this._uni = 0; ev.push({ t: 'union' }); const d = this.units.reduce((a, u) => a + this.atkOf(u) * urK(u), 0) * U.all * w; for (const e of this.alive.slice()) this._hit(ev, e, d, null, true); } }
    }
    return run(ev, skip);
  });

  D.Style = { MEMBERS, NEED, PETS, SIDE, sideOf, active, count, of };

  /* ---------------- 介面 ---------------- */
  const INFO = {
    dot: { ic: '🔥', zh: '持續傷害', en: 'Damage over Time',
      d: ['持續傷害 +25%；敵人倒下時，身上剩的持續傷害會傳給其他敵人。', 'Damage over time +25%. When an enemy falls, what is left on it spreads to the others.'],
      m: ['先把持續傷害掛滿，再打倒最弱的那隻，讓它蔓延出去。', 'Stack it up first, then finish the weakest enemy to make it spread.'], t: ['bookstore', 'blackcat', 'imp', 'candy'] },
    burst: { ic: '⚔️', zh: '直傷集火', en: 'Focus Fire',
      d: ['每打中同一個敵人一次，對牠的傷害就再高一點，最多疊 6 層（點消 8 層）。', 'Every hit on the same enemy makes the next one stronger, up to 6 stacks (8 in Tap).'],
      m: ['層數跟著敵人，換目標不會消失。選好目標集中打，最能發揮。', 'Stacks stay on the enemy even if you switch targets. Pick one and focus it.'], t: ['crimson', 'nightwing', 'magician', 'candy'] },
    shield: { ic: '🛡', zh: '護盾反擊', en: 'Shield Counter',
      d: ['護盾越厚，我方傷害越高；擋下的傷害會反擊敵人。', 'The thicker your shields, the harder you hit; blocked damage strikes back.'],
      m: ['自動戰鬥看自己的護盾；轉珠、連線、點消看減傷和隊伍護盾，另外受到的攻擊傷害 -10%。', 'Auto uses each character\'s own shield. Puzzle, Chain and Tap use damage reduction and the team shield, and attacks deal 10% less damage to you.'],
      t: ['anlilith', 'waterduo', 'candleduo', 'blackcat'] },
    ctrl: { ic: '⛓', zh: '控場處刑', en: 'Lockdown',
      d: ['打被控制的敵人更痛，血量很低時直接打倒；被控制的敵人打過來也比較輕。', 'Hit controlled enemies harder and finish them off at low HP; their attacks hurt less too.'],
      m: ['被控制＝自動戰鬥：沉睡、定身、混亂、沉默、減速；轉珠、連線、點消：行動被延遲後 3 回合內，或正處於易傷。', 'Controlled means: in Auto, asleep, stunned, confused, silenced or slowed; in Puzzle, Chain and Tap, delayed within the last 3 turns or Vulnerable.'],
      t: ['tatiduo', 'corwin', 'tang', 'lunap'] },
    heal: { ic: '💗', zh: '溢補', en: 'Overheal',
      d: ['補滿後多出來的血會變成大量傷害，有補到的血也有一部分變成傷害。4 位時傷害再 ×1.5。', 'Extra healing turns into heavy damage, and part of real healing does too. With four members the damage is ×1.5.'],
      m: ['連線和點消的溢補傷害能穿過珠子盾，多出來的血也會變成隊伍護盾。', 'In Chain and Tap, this damage goes through orb shields and extra healing also builds a team shield.'],
      t: ['lunap', 'dessert', 'mermaid', 'xiang'] },
    dusk: { ic: '🌗', zh: '日夜切換', en: 'Day & Night',
      d: ['白天光系強、回復更多；夜晚暗系強。切換的瞬間有爆發：入夜對全體敵人造成傷害，破曉回復隊伍。', 'Light characters are stronger by day (healing too), dark ones by night. Switching bursts: nightfall hits all enemies, daybreak heals the team.'],
      m: ['轉珠、連線、點消：消的月光金珠比較多就變白天，夜幕暗珠比較多就變夜晚。自動戰鬥：光系放大招變白天，暗系放大招變夜晚。同一邊待越久，加成越弱，但下次切換的爆發越強。', 'Puzzle, Chain and Tap: clear more Moonlight Gold orbs for day, more Night Dark orbs for night. Auto: a light ultimate brings day, a dark one brings night. The longer you stay, the weaker the bonus but the bigger the next burst.'],
      t: ['tang', 'llwings', 'witch', 'candy'] },
    luck: { ic: '🃏', zh: '賭運茶牌', en: 'Tea Card Gamble',
      d: ['每回合翻一張茶牌。出手前可以再賭一次：賭贏效果加倍，最多 4 倍；賭輸這回合攻擊 -10%。', 'Flip a tea card every turn. Before you act you may gamble: win and it doubles, up to ×4; lose and the team has -10% ATK this turn.'],
      m: ['每回合開始會自動翻牌，按「收手」或「再賭一次」就好；不想每回合跳出來，可以在視窗下方關掉。♠ 全隊攻擊、♥ 減傷和回復、♦ 技能冷卻變快、♣ 打全體敵人、🃏 鬼牌四種都有。每輸一次，下次勝率 +20%，連輸兩次後必中。自動戰鬥照你選的賭法：穩健、看情況、梭哈。', 'A card flips at the start of every turn: press Hold or Gamble. You can turn the pop-up off at the bottom of the card. ♠ team ATK, ♥ damage reduction and healing, ♦ faster skills, ♣ hits all enemies, 🃏 joker does all four. Each loss adds 20% to your next chance, so after two losses the next one always wins. Auto follows your style: Safe, Smart or All-in.'],
      t: ['bluebox', 'selina', 'steam', 'umi'] },
    haste: { ic: '⚡', zh: '加速連動', en: 'Tempo Rush',
      d: ['放技能會累積節拍，集滿 4 拍，全隊立刻再打一輪。', 'Skills build beats. At 4 beats the whole team attacks once more.'],
      m: ['轉珠、連線、點消：每回合 +1 拍，流派成員放技能 +2 拍。自動戰鬥：成員放技能 +1 拍，放大招 +2 拍。4 位時追打的傷害再 ×1.25。', 'Puzzle, Chain and Tap: +1 beat each turn, +2 when a member uses a skill. Auto: +1 for a member skill, +2 for an ultimate. With four members the extra attack is ×1.25.'],
      t: ['nihuai', 'sugarduo', 'steam', 'tatiduo'] },
    duo: { ic: '👯', zh: '雙人合擊', en: 'Duo Strike',
      d: ['雙人角色打中敵人時，搭檔會補一刀。4 位都是雙人角色時，每 4 回合放一次「合體大招」，打全體敵人。', 'When a duo character lands a hit, the partner strikes too. With four duos, a Union Strike hits all enemies every 4 turns.'],
      m: ['一張卡有兩個人就是雙人角色。UR 雙人角色本來就強，補刀的傷害比較低。', 'Any card with two people counts as a duo. UR duos are already strong, so their partner hits are weaker.'],
      t: ['tatiduo', 'anlilith', 'candleduo', 'sinkmoon'] },
    steal: { ic: '🗝', zh: '偷取逆轉', en: 'Turnabout',
      d: ['成員每回合第一次打中敵人時，偷走牠的一個增益，換成全隊攻擊 +20%。敵人沒有增益，就偷牠 4% 攻擊力給全隊，可以一直疊。', "Each member's first hit every turn steals one buff from the enemy and turns it into +20% team ATK. If there is none, it steals 4% ATK for the team, and this stacks."],
      m: ['同一個敵人最多偷 5 層，全隊最多疊 10 層。對會反擊、硬化、狂暴的首領特別有用。', 'Up to 5 stacks per enemy and 10 for the team. Great against bosses that reflect, harden or rage.'],
      t: ['magician', 'crimson', 'mowei', 'candy'] }
  };
  D.Style.INFO = INFO; const UI = D.UI; if (!UI || !UI.ACT || typeof document === 'undefined') return;
  const nm = k => L(INFO[k].zh, INFO[k].en), cname = id => { const c = D.charById[id]; return c ? UI.esc(D.tr ? D.tr(c.name) : c.name) : ''; };
  D.Style.name = nm;
  /* 篩選下方的一行說明:目前隊伍差幾位(圖鑑沒有隊伍,只寫效果) */
  D.Style.hint = (k, ids) => { const fx = L(INFO[k].d[0], INFO[k].d[1]); if (!ids) return fx; const n = count(ids, k), need = needOf(k);
    if (active(ids)[k]) return `<b>✓ ${L('隊伍已啟動', 'Active in your team')}</b>　${fx}`;
    if (k === 'dusk') { const d = ids.filter(i => sideOf(i) === 'day').length, m = ids.filter(i => sideOf(i) === 'night').length; return `<b>${L(`目前光系 ${d} 位、暗系 ${m} 位`, `Light ${d}, dark ${m}`)}</b>　${L('要 4 位，而且兩邊都有', 'needs 4 in total, with both sides')}`; }
    return `<b>${L(`隊伍 ${n}/${need}，再選 ${need - n} 位就啟動`, `Team ${n}/${need}, ${need - n} more to activate`)}</b>　${fx}`; };
  /* 戰鬥中的日夜標籤:現在是白天還是夜晚、加成剩多少、下次切換爆發有多強(4 格) */
  D.Style.phaseHTML = b => { const p = b && b._ph; if (!p) return ''; const day = p.s === 'day', C = CFG.dusk[b.style || 'auto'], pc = Math.round(C.dmg * at(FADE, p.n) * 100), lv = Math.min(4, p.n + 1);
    return `<em class="ph ${p.s}" data-act="phinfo">${day ? '☀ ' + L('白天', 'Day') : '☾ ' + L('夜晚', 'Night')} ${day ? L('光系', 'Light') : L('暗系', 'Dark')} +${pc}%<i>${'●'.repeat(lv)}${'○'.repeat(4 - lv)}</i></em>`; };
  D.Style.phaseBadge = (host, b) => {
    if (!host) return; let e = host.querySelector('.ph-badge'); const p = b && b._ph; if (!p) { if (e) e.remove(); return; }
    if (!e) { e = document.createElement('button'); e.className = 'ph-badge'; e.dataset.act = 'phinfo'; host.appendChild(e); }
    const day = p.s === 'day', lv = Math.min(4, p.n + 1); e.dataset.s = p.s; e.setAttribute('aria-label', day ? L('白天', 'Day') : L('夜晚', 'Night'));
    e.innerHTML = `<b>${day ? '☀' : '☾'}</b><span>${day ? L('光 ', '') : L('暗 ', '')}+${Math.round(CFG.dusk[b.style].dmg * at(FADE, p.n) * 100)}%</span><i>${'●'.repeat(lv)}${'○'.repeat(4 - lv)}</i>`;
  };
  /* 節拍(加速連動)、合體大招倒數(雙人合擊) */
  D.Style.chips = p => { if (off() || !p || !p.units) return ''; const S = ps(p), o = []; const tag = (ic, v, t) => `<em data-act="ststip" data-t="${UI.esc(t)}">${ic}${v}</em>`;
    if (S.haste) o.push(tag('⚡', `${p._beat | 0}/${CFG.haste[p.style].need}`, L(`⚡ 節拍 ${p._beat | 0}/${CFG.haste[p.style].need}：每回合 +1，加速連動成員放技能 +2，集滿全隊再打一輪`, `⚡ Beats ${p._beat | 0}/${CFG.haste[p.style].need}: +1 each turn, +2 when a Tempo Rush member uses a skill. Full: the whole team attacks again`)));
    if (S.duo === FOUR) { const n = CFG.duo[p.style].every - (p._uni | 0); o.push(tag('👯', n, L(`👯 再 ${n} 回合放合體大招`, `👯 Union Strike in ${n} turn${n > 1 ? 's' : ''}`))); } return o.join(''); };
  D.Style.beatHTML = b => { if (off() || !b || !b.allies) return ''; const S = st(b), n = CFG.duo.auto.every - (b.round | 0) % CFG.duo.auto.every; return (S.haste ? `<em class="ph lk" data-act="styleinfo">⚡ ${L('節拍', 'Beats')} ${b._beat | 0}/${CFG.haste.auto.need}</em>` : '') + (S.duo === FOUR ? `<em class="ph lk" data-act="styleinfo">👯 ${n === CFG.duo.auto.every ? L('合體大招！', 'Union!') : L(`再 ${n} 回合`, `in ${n}`)}</em>` : ''); };
  /* ---------- 茶牌 ---------- */
  const GLYPH = { spade: '♠', heart: '♥', diamond: '♦', club: '♣', joker: '🃏' }, pct = x => Math.round(x * 100) + '%';
  const cardFx = (s, v, m) => ({ spade: L(`全隊攻擊 +${pct(LK.atk * v)}`, `Team ATK +${pct(LK.atk * v)}`), heart: L(`受傷 -${pct(LK.guard * v)}，回復 ${pct(LK.heal * v)} 生命`, `Damage taken -${pct(LK.guard * v)}, heal ${pct(LK.heal * v)} HP`), diamond: L(`${v} 位角色技能快 1 回合`, `${v} skill cooldown${v > 1 ? 's' : ''} -1 turn`), club: L(`對全體敵人造成${v > 2 ? '大量' : v > 1 ? '中等' : '少量'}傷害`, `${v > 2 ? 'Heavy' : v > 1 ? 'Solid' : 'Light'} damage to all enemies`) }[s] || L(`四種效果都有，×${v}`, `All four effects at ×${v}`));
  const cardHTML = (k, cls) => `<div class="tc ${cls || ''} ${k.suit}${k.st === 'bust' || k.st === 'lost' ? ' bust' : ''}"><i>${GLYPH[k.suit]}</i><b>${GLYPH[k.suit]}</b><em>×${k.lv}</em></div>`;
  /* 左上角的小牌:還能賭的時候會發亮,點一下打開大牌 */
  D.Style.luckBadge = (host, p) => {
    if (!host) return; let e = host.querySelector('.lk-badge'); const k = p && p.luckInfo && p.luckInfo(); if (!k) { if (e) e.remove(); return; }
    if (!e) { e = document.createElement('button'); e.className = 'lk-badge'; e.dataset.act = 'luckopen'; host.appendChild(e); }
    e.classList.toggle('can', !!k.can); e.classList.toggle('low', !!p._ph); e.classList.toggle('bust', k.st === 'bust' || k.st === 'lost'); e.setAttribute('aria-label', L('茶牌', 'Tea card'));
    e.innerHTML = `<b class="${k.suit}">${GLYPH[k.suit]}<small>×${k.lv}</small></b><span>${k.st === 'bust' || k.st === 'lost' ? L('賭輸', 'Lost') : k.can ? L('再賭 ', 'Bet ') + pct(k.chance) : k.st === 'done' ? L('已生效', 'In play') : L('收手', 'Held')}</span>`;
  };
  const cur = () => { const t = D.PuzzleUI && D.PuzzleUI._test; return t && t.P ? t : null; };
  let lkOv = null, lkAt = 0;
  const popOn = () => D.Game.s.luckPop !== 0;   // 每回合自動跳出來(預設開,視窗下方可以關)
  const lkDraw2 = note => { const t = cur(), k = t && t.P.luckInfo(); if (!lkOv || !k) return; const lost = k.st === 'bust' || k.st === 'lost', dots = '●'.repeat(k.luck) + '○'.repeat(Math.max(0, 2 - k.luck));
    lkOv.querySelector('.lk-in').innerHTML = `<h3>${lost ? L('賭輸了…', 'You lost…') : note === 'win' ? L('賭贏了！', 'You won!') : L('這回合的茶牌', "This turn's card")}</h3>${cardHTML(k, note === 'deal' ? 'deal' : note ? 'flip' : '')}<p class="lk-fx">${lost ? L('這回合全隊攻擊 -10%，下次勝率 +20%', 'Team ATK -10% this turn, next chance +20%') : cardFx(k.suit, k.lv)}</p>
      <p class="sub">${k.can ? (k.chance >= 1 ? L('幸運滿了，這次必中！', 'Luck is full: this one cannot fail!') : L(`賭贏變成：${cardFx(k.suit, k.lv * 2)}`, `Win: ${cardFx(k.suit, k.lv * 2)}`)) : lost ? '' : k.st === 'done' ? L('這張牌已經生效', 'This card is already in play') : L('已經是最高 4 倍', 'Already at the maximum ×4')}<br>${L('幸運', 'Luck')} ${dots}</p>
      <div class="row lk-b"><button class="btn" data-act="luckhold">${k.can ? L('收手', 'Hold') : L('知道了', 'OK')}</button>${k.can ? `<button class="btn primary" data-act="luckbet">${L('再賭一次', 'Gamble')} ${pct(k.chance)}</button>` : ''}</div>
      <button class="lk-auto" data-act="luckpop">${popOn() ? L('☑ 每回合自動翻牌', '☑ Show a card every turn') : L('☐ 每回合自動翻牌', '☐ Show a card every turn')}</button>`; };
  const lkOpen = note => { const t = cur(); t.P._lk.ask = false; lkOv = UI.overlay('<div class="dialog lk-in"></div>', 'center lk-ov', () => { lkOv = null; }); lkAt = note ? Date.now() : 0; lkDraw2(note); };
  /* 每回合一開始自動翻牌。free() = 現在可以打擾玩家(沒在動畫、沒在拖珠子);有別的視窗或教學就等它關掉。玩家先出手了就不跳 */
  let lkWait = 0;
  D.Style.luckAsk = (p, free, wait) => {
    clearTimeout(lkWait); const k = p && p._lk; if (off() || !k || !k.ask || !popOn()) return;
    const go = () => { const t = cur(), i = p.luckInfo(); if (!t || t.P !== p || !k.ask || !i || !i.can) return; if (!free() || UI.stack.length || (D.Tut && D.Tut.on && D.Tut.on())) { lkWait = setTimeout(go, 200); return; } D.sfx && D.sfx('pick', { k: 4 }); lkOpen('deal'); };
    lkWait = setTimeout(go, wait || 60);
  };
  UI.ACT.luckpop = () => { D.Game.s.luckPop = popOn() ? 0 : 1; D.Game.save(); lkDraw2(); };
  /* 自動戰鬥:每回合翻出大牌閃一下,不用按 */
  D.Style.luckFlash = (e, spd) => { const h = document.querySelector('#s-battle'); if (!h || !e || !e.suit || !popOn()) return; const o = h.querySelector('.lk-flash'); if (o) o.remove(); const d = document.createElement('div'); d.className = 'lk-flash'; d.style.setProperty('--lt', (1.15 / Math.max(1, spd || 1)) + 's'); d.innerHTML = cardHTML({ suit: e.suit, lv: e.lv, st: e.bust ? 'bust' : 'open' }, 'deal') + `<b>${e.bust ? L('賭輸 攻擊 -10%', 'Lost: ATK -10%') : cardFx(e.suit, e.lv)}</b>`; h.appendChild(d); setTimeout(() => d.remove(), 1250 / Math.max(1, spd || 1)); };
  UI.ACT.luckopen = () => { const t = cur(); if (!t || lkOv || !t.P.luckInfo()) return; if (t.busy) { UI.toast(L('請等這一手結束', 'Wait for this move to finish')); return; } D.sfx && D.sfx('tap'); lkOpen(); };
  const early = () => Date.now() - lkAt < 450;   // 剛跳出來時,正在點珠子的手指不會誤按
  UI.ACT.luckhold = () => { if (early()) return; if (lkOv) UI.close(lkOv); };
  UI.ACT.luckbet = () => { const t = cur(); if (!t || !lkOv || t.busy || early()) return; const w = t.P.gamble(); if (w == null) return; D.sfx && D.sfx(w ? 'combo' : 'nope', { n: w ? 6 + t.P.luckInfo().lv * 2 : 0 }); lkDraw2(w ? 'win' : 'lose'); if (!t.P.luckInfo().can) { const o = lkOv; setTimeout(() => { if (lkOv === o && o) UI.close(o); }, 1500); }   /* 賭輸或已經 4 倍:看完結果自動關 */ D.Style.luckBadge(document.querySelector('.pz-arena'), t.P); };
  /* 自動戰鬥:這回合的牌 + 賭法(點一下換) */
  const POLN = { safe: ['穩健', 'Safe'], smart: ['看情況', 'Smart'], allin: ['梭哈', 'All-in'] };
  D.Style.luckHTML = b => { const k = b && b._lk; if (!k || !k.suit) return ''; const lost = k.st === 'lost' || k.st === 'bust', p = luckPol(b); return `<em class="ph lk ${lost ? 'bust' : ''}" data-act="luckpol">${lost ? '✕' : GLYPH[k.suit]} ×${k.lv}<i>${L('賭法：', 'Style: ')}${L(POLN[p][0], POLN[p][1])}</i></em>`; };
  UI.ACT.luckpol = () => { const s = D.Game.s, n = POL[(POL.indexOf(POL.includes(s.luckPol) ? s.luckPol : 'smart') + 1) % 3]; s.luckPol = n; D.Game.save(); const fc = document.querySelector('#fchips'); if (fc) fc._sig = null; UI.toast({ safe: L('穩健：不賭，每回合拿基本效果', 'Safe: never gamble'), smart: L('看情況：勝率 60% 以上才賭', 'Smart: gamble at 60% or better'), allin: L('梭哈：每回合一路賭到 4 倍', 'All-in: always push for ×4') }[n]); };
  UI.ACT.ststip = d => UI.toast(d.t);
  UI.ACT.phinfo = () => UI.toast(L('圓點越多，下次切換的爆發越強', 'More dots: the next switch bursts harder'));
  /* 編隊頁:三種流派目前幾位、有沒有啟動 */
  D.Style.teamHTML = ids => D.STYLE_HIDE ? '' : `<button class="sty-team" data-act="styleinfo"><b>${L('流派', 'Playstyle')}</b>${Object.keys(INFO).map(k => [k, count(ids, k), !!active(ids)[k]]).filter(x => x[2] || x[1] >= 2).sort((a, b) => b[2] - a[2] || b[1] - a[1]).slice(0, 5).map(([k]) => { const n = count(ids, k), need = needOf(k), on = !!active(ids)[k] || (off() && n >= need), lack = k === 'dusk' && n >= 4 && !on ? (ids.some(i => sideOf(i) === 'day') ? L('缺暗系', 'needs dark') : L('缺光系', 'needs light')) : ''; return `<span class="sty${on ? ' on' : ''}">${INFO[k].ic} ${nm(k)} ${on ? '✓' : lack || n + '/' + need}</span>`; }).join('') || `<span class="sty">${L('還沒有成形，點我看名單', 'None yet. Tap to see the list')}</span>`}<em>ⓘ</em></button>`;
  D.Style.charHTML = id => { const l = of(id); return l.length && !D.STYLE_HIDE ? `<div class="skill sty-char"><h4><span>${L('流派', 'Playstyle')}</span></h4><p>${l.map(k => `<b>${INFO[k].ic} ${nm(k)}</b>：${L(INFO[k].d[0], INFO[k].d[1])}`).join('<br>')}<br><small>${l.filter(k => k !== 'dusk').length ? L(`同流派上場 ${NEED} 位就會啟動。`, `Active when ${NEED} members of the same playstyle are in the team. `) : ''}${sideOf(id) ? L(`日夜切換：${sideOf(id) === 'day' ? '光系' : '暗系'}，要 4 位都是光系或暗系、而且兩邊都有。`, `Day & Night: ${sideOf(id) === 'day' ? 'light' : 'dark'}. Needs all 4 members to be light or dark, with both present.`) : ''}</small></p></div>` : ''; };
  const infoHTML = () => { const g = D.Game; return `<h3 class="sty-h">${L('流派', 'Playstyles')}</h3><p class="sub">${L(`同流派的角色上場 ${NEED} 位以上就會啟動，四種模式都有效。日夜切換比較特別，要 4 位都是光系或暗系、而且兩邊都有。`, `Bring ${NEED} or more members of one playstyle to activate it, in all four modes. Day & Night is special: all 4 members must be light or dark, with both present.`)}</p>` + Object.keys(INFO).map(k => {
    const I = INFO[k], own = I.t.every(id => g.owned(id));
    return `<section class="sty-box"><h4>${I.ic} ${nm(k)}</h4><p>${L(I.d[0], I.d[1])}</p><p class="sub">${L(I.m[0], I.m[1])}</p>
      <div class="sty-mem">${MEMBERS[k].map(id => `<span class="${g.owned(id) ? '' : 'no'}">${k === 'dusk' ? (sideOf(id) === 'day' ? '☀ ' : '☾ ') : ''}${cname(id)}</span>`).join('')}</div>
      <div class="sty-ex"><span>${L('範例（不用 UR）：', 'Example (no UR): ')}${I.t.map(cname).join(L('、', ', '))}</span><button class="btn sm" data-act="stylefind" data-k="${k}">${L('找角色', 'Find')}</button>${own ? `<button class="btn sm" data-act="styleteam" data-k="${k}">${L('套用', 'Use')}</button>` : ''}</div></section>`; }).join('') + `<p class="sub">${L('暗掉的是還沒擁有的角色。追擊、召喚沒有流派效果，但在套裝秘境有專屬套裝。', 'Dimmed names are not owned yet. Follow-up and summon teams have their own gear sets in Set Dungeons instead.')}</p>`; };
  UI.ACT.styleinfo = () => UI.sheet(infoHTML());
  UI.ACT.styleteam = d => { const I = INFO[d.k], g = D.Game; if (!I || !I.t.every(id => g.owned(id))) return; g.s.team = I.t.slice(); g.save(); UI.closeTop(); if (UI.onTeamChange) UI.onTeamChange(); UI.go('team'); UI.toast(L('已換成這個隊伍', 'Team updated')); };
  const css = document.createElement('style'); css.textContent = `
  .sty-team{display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:100%;min-height:44px;margin:8px 0 0;padding:8px 12px;border:1px solid rgba(217,214,234,.35);border-radius:14px;background:rgba(40,26,78,.72);color:#efe9ff;text-align:left;font-size:13px}.sty-team b{margin-right:2px}.sty-team em{margin-left:auto;font-style:normal;opacity:.8}
  .sty{padding:3px 9px;border-radius:12px;background:rgba(255,255,255,.08);color:#cbbfe8;white-space:nowrap}.sty.on{background:#d9d6ea;color:#2a1a55;font-weight:700}
  .ph{display:inline-flex!important;align-items:center;gap:6px;font-style:normal;font-weight:700}.ph i{font-style:normal;font-size:.72em;letter-spacing:1px}.fchips em.ph.day{background:linear-gradient(180deg,#ffe9a8,#e9b64a)!important;color:#3b2505!important;border-color:#fff2c9!important}.fchips em.ph.night{background:linear-gradient(180deg,#4b46a8,#1e1a55)!important;color:#fff!important;border-color:#b9b4ff!important}
  .pz-arena{position:relative}.ph-badge{position:absolute;left:4px;top:8px;z-index:4;display:flex;flex-direction:column;align-items:center;gap:1px;width:58px;min-height:62px;padding:5px 0;border-radius:14px;border:1px solid;line-height:1.2}.ph-badge b{font-size:22px;line-height:1}.ph-badge span{font-size:11px;font-weight:700;white-space:nowrap}.ph-badge i{font-style:normal;font-size:9px;letter-spacing:1px}
  .ph-badge[data-s=day]{background:linear-gradient(180deg,#ffe9a8,#e9b64a);color:#3b2505;border-color:#fff2c9}.ph-badge[data-s=night]{background:linear-gradient(180deg,#4b46a8,#1e1a55);color:#fff;border-color:#b9b4ff}
  .lk-badge{position:absolute;left:4px;top:8px;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:58px;min-height:62px;padding:4px 0;border-radius:12px}.lk-badge.low{top:74px;min-height:46px}
  .lk-badge b{font-size:24px;line-height:1}.lk-badge b small{font-size:12px;margin-left:1px}.lk-badge span{font-size:11px;font-weight:700;white-space:nowrap}.lk-badge.low b{font-size:19px}
  .lk-in{text-align:center;width:min(300px,86vw)}.lk-in h3{margin:0 0 10px}.lk-fx{margin:12px 0 2px;font-size:17px;font-weight:700;line-height:1.4}.lk-in .sub{margin:4px 0 12px;font-size:14px;line-height:1.6}.lk-b{justify-content:center;gap:10px}.lk-b .btn{min-width:112px;white-space:nowrap}
  .tc{position:relative;width:118px;height:164px;margin:0 auto;border-radius:14px;background:linear-gradient(160deg,#fffdf6,#efe6f7);border:2px solid #d9d6ea;box-shadow:inset 0 0 0 5px #fff,inset 0 0 0 6px #b9a3dc,0 8px 20px #0008;color:#2c1d4f}.tc i{position:absolute;left:14px;top:12px;font-style:normal;font-size:20px;line-height:1}.tc b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:70px;line-height:1}.tc em{position:absolute;right:14px;bottom:11px;font-style:normal;font-weight:800;font-size:22px}
  .tc.heart,.tc.diamond,.lk-badge b.heart,.lk-badge b.diamond{color:#c92757}.tc.joker{color:#6b3fb8}.tc.bust{filter:grayscale(1) brightness(.72);transform:rotate(-7deg)}.tc.flip{animation:tcflip .45s ease-out}.tc.deal{animation:tcdeal .5s ease-out}.tc.deal::after{content:'✦';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:12px;background:repeating-linear-gradient(45deg,#6a4aa8 0 10px,#8465c4 10px 20px);box-shadow:inset 0 0 0 5px #efeaff;color:#efeaff;font-size:48px;opacity:0;animation:tcback .5s linear}@keyframes tcdeal{0%{transform:translateY(-60px) rotateY(180deg) scale(.8)}50%{transform:rotateY(90deg)}100%{transform:none}}@keyframes tcback{0%,50%{opacity:1}51%,100%{opacity:0}}
  .lk-auto{display:block;min-height:40px;margin:8px auto 0;padding:4px 12px;border:0;background:none;color:#d8cdf0;font-size:13px}.lk-flash{position:absolute;left:0;right:0;top:59%;z-index:30;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:10px;animation:lkfl var(--lt,1.1s) ease both}.lk-flash b{display:inline-block;margin-top:10px;padding:5px 14px;border-radius:14px;background:#1a0f2de6;color:#fff;font-size:15px}.lk-flash .tc{margin:0;width:82px;height:114px}#s-battle:has(.lk-flash) .fchips .lk{visibility:hidden}.lk-flash .tc b{display:flex;margin:0;padding:0;background:none;color:inherit;font-size:50px}.lk-flash>b{margin:0;max-width:190px}@keyframes lkfl{0%{opacity:0}12%,80%{opacity:1}100%{opacity:0}}@keyframes tcflip{0%{transform:rotateY(90deg) scale(.9)}100%{transform:none}}
  .lk-badge.can{animation:lkp 1.6s ease-in-out infinite}@keyframes lkp{50%{box-shadow:0 0 0 3px #ffe08a}}@media (prefers-reduced-motion:reduce){.tc.flip,.tc.deal,.tc.deal::after,.lk-badge.can{animation:none}}
  .fchips em.ph.lk{background:linear-gradient(180deg,#fffdf6,#e6dcf3)!important;color:#2c1d4f!important;border-color:#fff!important}.fchips em.ph.lk.bust{filter:grayscale(1) brightness(.8)}.fchips em.ph.lk i{font-size:12px;letter-spacing:0}
  .fchips em.ph{padding:3px 10px;border-radius:12px;border:1px solid;font-size:13px}
  .sty-h{margin:0 0 4px;letter-spacing:.12em}.sty-box{margin:10px 0;padding:12px;border-radius:14px;background:rgba(255,255,255,.06)}.sty-box h4{margin:0 0 4px;font-size:17px}.sty-box p{margin:4px 0;font-size:14px;line-height:1.55}
  .sty-ex .btn{flex:none;min-width:68px;white-space:nowrap}.dg-groups{flex-wrap:wrap}.dg-groups button{white-space:nowrap}
  .sty-mem{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.sty-mem span{padding:2px 8px;border-radius:9px;background:rgba(217,214,234,.18);font-size:13px}.sty-mem .no{opacity:.45}.sty-ex{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;color:#e0d6f7}.sty-char p{line-height:1.6}`;
  document.head.appendChild(css);
})();
