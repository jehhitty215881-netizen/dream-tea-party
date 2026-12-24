/* 夢境茶會 — 流派(DC.Style)2026-12-24
 *
 * 同流派的角色上場 3 位以上,就啟動該流派的效果(四種模式都有):
 *   護盾反擊 shield:護盾越厚(轉珠類:減傷越多、隊伍護盾越厚),我方傷害越高;擋下的傷害會反擊攻擊者;轉珠類另外受傷 -10%。
 *   控場處刑 ctrl  :打「被控制」的敵人更痛;被控制的敵人生命很低時直接打倒,牠打過來的傷害也比較低。
 *       被控制 = 自動戰鬥:沉睡、定身、混亂、沉默、減速;轉珠類:行動被延遲後 3 回合內,或正處於易傷。
 *   溢補 heal      :補滿後多出來的血變成傷害的比例大幅提高,有效回復也有一部分變成傷害;轉珠類還會多給隊伍護盾;4 位治療時再 ×1.5。
 * 套裝(equipment-v2-draft.js 的 STYLE_SET_DEFS)的戰鬥效果也在這裡:stShield 荊棘茶盾、stSummon 布偶劇場、stChase 星塵回聲。
 * 寫法:在 elements.js 之後包一層 Puzzle / Battle 的方法,核心引擎沒有改。D.STYLE_OFF = true 可以整個關掉(測試、量數值用)。
 * 數值全部在 CFG,改了要重新量平衡(docs/styles.md)。 */
(function () {
  'use strict';
  const D = globalThis.DC = globalThis.DC || {}; if (!D.Battle || !D.PZ || !D.PZ.Puzzle) return;
  const L = (zh, en) => (D.L ? D.L(zh, en) : zh), NEED = 3, FOUR = 1.5;
  const MEMBERS = {
    shield: ['candy', 'moon', 'witch', 'bluerose', 'steam', 'xinai', 'yuzaip', 'wuling', 'waterduo', 'sinkmoon', 'candleduo', 'anlilith', 'blackcat', 'butterfly', 'tilsina', 'mowei', 'mermaid', 'violetring'],
    ctrl: ['dreameater', 'clockgoth', 'bookstore', 'alice', 'tita', 'yanran', 'oneira', 'selina', 'blackdog', 'corwin', 'mowei', 'lovesick', 'tatiduo', 'tang', 'bouquet', 'imp', 'nightalice', 'qi', 'wuling'],
    heal: ['candy', 'moon', 'mushroom', 'witch', 'bluerose', 'mermaid', 'butterfly', 'glassbox', 'lumi', 'lunap', 'yuzaip', 'dessert']
  };
  const CFG = D.STYLE_CFG = {
    shieldMax: 0.25,
    auto: { shield: { per: 1.6, max: 0.6, back: 2.5 }, ctrl: { cut: 0.2, dmg: 0.4, kill: 0.2, boss: 0.08 }, heal: { over: 9, real: 4 } },
    drag: { shield: { per: 0.9, max: 0.4, back: 1.6, cut: 0.1 }, ctrl: { cut: 0.35, dmg: 0.5, kill: 0.2, boss: 0.08 }, heal: { over: 0.6, real: 0.2, shield: 0.1 } },
    chain: { shield: { per: 1.2, max: 0.5, back: 2, cut: 0.1 }, ctrl: { cut: 0.25, dmg: 0.5, kill: 0.2, boss: 0.08 }, heal: { over: 4, real: 1.8, shield: 0.3 } },
    tap: { shield: { per: 1.4, max: 0.55, back: 2, cut: 0.1 }, ctrl: { cut: 0.25, dmg: 0.4, kill: 0.15, boss: 0.06 }, heal: { over: 4, real: 2, shield: 0.3 } },
    set: { shieldGive: 0.2, shieldDmg: 0.3, petPow: 0.4, petHelp: 0.25, puppet: 0.5, petDrag: 0.2, chasePow: 0.3, echo: 0.25 }
  };
  const PETS = ['bookstore', 'blackcat', 'mushroom', 'tilsina', 'umi', 'bluebox', 'tang'];   // 會召喚的角色(轉珠類布偶劇場 2 件用)
  const off = () => !!D.STYLE_OFF, idOf = u => u.id || (u.spec && u.spec.id), sb = u => (u && u.setBonuses) || {};
  const count = (ids, k) => ids.filter(id => MEMBERS[k].includes(id)).length;
  const active = ids => { const o = {}; if (!off()) for (const k in MEMBERS) { const n = count(ids, k); o[k] = n >= 4 ? FOUR : n >= NEED ? 1 : 0; } return o; };   // 0 = 沒啟動、1 = 3 位、FOUR = 4 位(只有溢補會用到這個倍率)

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
    if (s.stChase2 && (e.fam === '♪' || e.fam === '✦')) k += CFG.set.chasePow;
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
    const before = on ? this.sum0(t, 'shield') : 0, r = run(t, dmg, info);
    if (on && before > 0 && !this.result) {
      const got = before - this.sum0(t, 'shield'), foe = info.src, at = t.alive ? this.atkOf(t) : 0;
      if (got > 0 && foe.alive && at > 0 && !this.barrierUp(foe) && !this._ctr) {
        this._ctr = true; try { this.dealDamage(t, foe, { mult: got * CFG.auto.shield.back / at, noCrit: true, noElem: true, true: true, fam: '🛡', style: true }); } finally { this._ctr = false; }
      }
    }
    return r;
  });
  wrap(B, 'heal', function (run, src, t, amt, info) {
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
  wrap(B, 'encoreHit', function (run, u) {
    run(u); if (off() || !u || !u.alive || this.result || !sb(u).stChase4 || this.has(u, 'confuse')) return;
    const t = this.pickFoe(u, 'fam'); if (t) this.dealDamage(u, t, { mult: CFG.set.echo, fam: '✧' }, { skill: false });
  });

  /* ---------------- 轉珠 / 連線 / 點消 ---------------- */
  const P = D.PZ.Puzzle.prototype, ps = p => p._styleOn || (p._styleOn = active(p.units.map(idOf))), pc = p => CFG[p.style] || CFG.drag;
  const slowed = (p, e) => p.turn - (e.dlyT == null ? -9 : e.dlyT) <= 3 || p.buffs.some(b => b.k === 'weak');
  const cover = p => Math.min(1, 1 - Math.max(0, 1 - p.buffs.filter(b => b.k === 'guard').reduce((a, b) => a + b.pct, 0))) + (p.gshield || 0) / Math.max(1, p.maxHp);

  wrap(P, '_spawn', function (run, i) {
    run(i); if (i === 0 && !off() && ps(this).heal) { this.cfg.overHeal = this.cfg.chainOverHeal = pc(this).heal.over * ps(this).heal; }
  });
  wrap(P, '_hit', function (run, ev, e, amount, src, tick) {
    if (off() || !e || !e.alive || !(amount > 0)) return run(ev, e, amount, src, tick);
    const S = ps(this), C = pc(this), u = src != null && src >= 0 ? this.units[src] : null; let k = 1;
    if (!tick && !this._elemInner) {
      if (S.shield && u) k += Math.min(C.shield.max, cover(this) * C.shield.per);
      if (u && sb(u).stShield4 && cover(this) > 0) k += CFG.set.shieldDmg;
      if (S.ctrl && slowed(this, e)) k += C.ctrl.dmg;
    }
    const rf = this._ovh || this._hs || this._ctr ? e.reflect : null; if (rf) e.reflect = null;   // 溢補、反擊的傷害不會被敵人反彈
    const ok0 = this._okMap, free = S.heal && (this._ovh || this._hs) && e.shield && this.style !== 'drag'; if (free) this._okMap = { [e.idx]: true };   // 溢補流派:連線 / 點消的溢補傷害穿過珠子盾(轉珠要照規則破盾)
    const r = run(ev, e, amount * k, src, tick); if (rf && e.alive) e.reflect = rf; if (free) this._okMap = ok0;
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
  wrap(P, '_heal', function (run, ev, amount, src, keep) {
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
  D.Style = { MEMBERS, NEED, PETS, active, count, of };

  /* ---------------- 介面 ---------------- */
  const INFO = {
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
      t: ['lunap', 'dessert', 'mermaid', 'xiang'] }
  };
  D.Style.INFO = INFO; const UI = D.UI; if (!UI || !UI.ACT || typeof document === 'undefined') return;
  const nm = k => L(INFO[k].zh, INFO[k].en), cname = id => { const c = D.charById[id]; return c ? UI.esc(D.tr ? D.tr(c.name) : c.name) : ''; };
  D.Style.name = nm;
  /* 編隊頁:三種流派目前幾位、有沒有啟動 */
  D.Style.teamHTML = ids => `<button class="sty-team" data-act="styleinfo"><b>${L('流派', 'Playstyle')}</b>${Object.keys(INFO).map(k => { const n = count(ids, k), on = n >= NEED; return `<span class="sty${on ? ' on' : ''}">${INFO[k].ic} ${nm(k)} ${on ? '✓' : n + '/' + NEED}</span>`; }).join('')}<em>ⓘ</em></button>`;
  D.Style.charHTML = id => { const l = of(id); return l.length ? `<div class="skill sty-char"><h4><span>${L('流派', 'Playstyle')}</span></h4><p>${l.map(k => `<b>${INFO[k].ic} ${nm(k)}</b>：${L(INFO[k].d[0], INFO[k].d[1])}`).join('<br>')}<br><small>${L(`同流派上場 ${NEED} 位就會啟動。`, `Active when ${NEED} members of the same playstyle are in the team.`)}</small></p></div>` : ''; };
  const infoHTML = () => { const g = D.Game; return `<h3 class="sty-h">${L('流派', 'Playstyles')}</h3><p class="sub">${L(`同流派的角色上場 ${NEED} 位以上就會啟動，四種模式都有效。`, `Bring ${NEED} or more members of one playstyle to activate it. Works in all four modes.`)}</p>` + Object.keys(INFO).map(k => {
    const I = INFO[k], own = I.t.every(id => g.owned(id));
    return `<section class="sty-box"><h4>${I.ic} ${nm(k)}</h4><p>${L(I.d[0], I.d[1])}</p><p class="sub">${L(I.m[0], I.m[1])}</p>
      <div class="sty-mem">${MEMBERS[k].map(id => `<span class="${g.owned(id) ? '' : 'no'}">${cname(id)}</span>`).join('')}</div>
      <div class="sty-ex"><span>${L('範例（不用 UR）：', 'Example (no UR): ')}${I.t.map(cname).join(L('、', ', '))}</span>${own ? `<button class="btn sm" data-act="styleteam" data-k="${k}">${L('套用', 'Use')}</button>` : ''}</div></section>`; }).join('') + `<p class="sub">${L('暗掉的是還沒擁有的角色。追擊、召喚沒有流派效果，但在套裝秘境有專屬套裝。', 'Dimmed names are not owned yet. Follow-up and summon teams have their own gear sets in Set Dungeons instead.')}</p>`; };
  UI.ACT.styleinfo = () => UI.sheet(infoHTML());
  UI.ACT.styleteam = d => { const I = INFO[d.k], g = D.Game; if (!I || !I.t.every(id => g.owned(id))) return; g.s.team = I.t.slice(); g.save(); UI.closeTop(); if (UI.onTeamChange) UI.onTeamChange(); UI.go('team'); UI.toast(L('已換成這個隊伍', 'Team updated')); };
  const css = document.createElement('style'); css.textContent = `
  .sty-team{display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:100%;min-height:44px;margin:8px 0 0;padding:8px 12px;border:1px solid rgba(217,214,234,.35);border-radius:14px;background:rgba(40,26,78,.72);color:#efe9ff;text-align:left;font-size:13px}.sty-team b{margin-right:2px}.sty-team em{margin-left:auto;font-style:normal;opacity:.8}
  .sty{padding:3px 9px;border-radius:12px;background:rgba(255,255,255,.08);color:#cbbfe8;white-space:nowrap}.sty.on{background:#d9d6ea;color:#2a1a55;font-weight:700}
  .sty-h{margin:0 0 4px;letter-spacing:.12em}.sty-box{margin:10px 0;padding:12px;border-radius:14px;background:rgba(255,255,255,.06)}.sty-box h4{margin:0 0 4px;font-size:17px}.sty-box p{margin:4px 0;font-size:14px;line-height:1.55}
  .sty-ex .btn{flex:none;min-width:68px;white-space:nowrap}.dg-groups{flex-wrap:wrap}.dg-groups button{white-space:nowrap}
  .sty-mem{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.sty-mem span{padding:2px 8px;border-radius:9px;background:rgba(217,214,234,.18);font-size:13px}.sty-mem .no{opacity:.45}.sty-ex{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;color:#e0d6f7}.sty-char p{line-height:1.6}`;
  document.head.appendChild(css);
})();
