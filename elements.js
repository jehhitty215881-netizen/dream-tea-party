/* 夢境茶會 — 元素反應(DC.Elem)
 *
 * 六種元素沿用珠子顏色:♦紅=炎、✦藍=潮、☾金=雷、♣紫=風、♠暗=霜、♥愛心=花(消愛心時對目標掛上花元素)。
 * 打中敵人會掛上「附著」(風不會附著);下一種會起反應的元素打上去,就消耗附著、觸發反應:
 *   沸茶(炎+潮)、糖融(炎+霜):這一下 ×1.5
 *   煙花(炎+雷):全體敵人追加 35% 傷害
 *   糖封(潮+霜):敵人行動延後 1 回合(同一隻 2 回合內只會被封一次),下一次受到的傷害 +20%
 *   月漣(潮+雷):2 回合持續傷害,每回合 = 這一下的 25%
 *   夢旋(風+炎/潮/雷/霜):把那種元素擴散到其他敵人身上,全體追加 25% 傷害
 *   玫焰(花+炎):3 回合持續傷害,每回合 = 這一下的 20%
 *   花香(花+潮):這一下 ×1.3,隊伍回復 3% 最大生命,下一回合攻擊 +10%
 * 首領 / 精英帶「元素護盾」:盾沒破之前打不到生命;能跟盾起反應的元素打盾 ×2、風 ×1.5、同元素 ×0.25、其他 ×0.6。
 * 怪物攻擊也帶元素:掛在我方身上,下一個能反應的元素打過來就觸發(傷害 ×1.3 / 凍結 = 下回合時間 -1.5 秒 / 感電・燃花 = 隊伍持續傷害)。
 * 消愛心(回血)會洗掉我方身上的附著。
 * 轉珠 / 連線 / 點消共用 Puzzle 引擎,自動戰鬥是 Battle 引擎;兩邊都在這裡掛上去,核心檔案只加了顯示用的幾行。
 * D.ELEM_OFF = true 可以整個關掉(測試用)。 */
(function () {
  'use strict';
  const D = window.DC = window.DC || {};

  const EL = {
    fire: { name: '炎', en: 'Flame', icon: '🔥', color: '#ff6a4d' },
    water: { name: '潮', en: 'Tide', icon: '💧', color: '#4ea8ff' },
    thunder: { name: '雷', en: 'Thunder', icon: '⚡', color: '#ffc94a' },
    wind: { name: '風', en: 'Wind', icon: '🌀', color: '#7fe0c8' },
    ice: { name: '霜', en: 'Frost', icon: '❄', color: '#a8d8ff' },
    grass: { name: '花', en: 'Bloom', icon: '🌸', color: '#ff8fc0' }
  };
  const ORB_EL = ['fire', 'water', 'thunder', 'wind', 'ice', 'grass'];   // 珠子編號 0~5 → 元素(毒珠 6 沒有元素)
  const R = {
    steam: { name: '沸茶', en: 'Brew', mult: 1.5 },
    melt: { name: '糖融', en: 'Glaze', mult: 1.5 },
    blast: { name: '煙花', en: 'Fireworks', mult: 1, aoe: 0.35 },
    freeze: { name: '糖封', en: 'Sugarlock', mult: 1, freeze: true, vuln: 0.2 },
    shock: { name: '月漣', en: 'Ripple', mult: 1, dot: 0.25, turns: 2 },
    swirl: { name: '夢旋', en: 'Whirl', mult: 1, aoe: 0.25, spread: true },
    blaze: { name: '玫焰', en: 'Rosefire', mult: 1, dot: 0.20, turns: 3 },
    bloom: { name: '花香', en: 'Blossom', mult: 1.3, heal: 0.03, atkUp: 0.10 }
  };
  const PAIR = { 'fire+water': 'steam', 'fire+ice': 'melt', 'fire+thunder': 'blast', 'ice+water': 'freeze', 'thunder+water': 'shock', 'fire+grass': 'blaze', 'grass+water': 'bloom' };
  const SWIRLABLE = new Set(['fire', 'water', 'thunder', 'ice']);

  /** 附著元素 aura 被元素 hit 打到:回傳反應 id,沒反應回傳 null */
  function react(aura, hit) {
    if (!aura || !hit || aura === hit) return null;
    if (hit === 'wind' || aura === 'wind') { const o = hit === 'wind' ? aura : hit; return SWIRLABLE.has(o) ? 'swirl' : null; }
    return PAIR[[aura, hit].sort().join('+')] || null;
  }
  /** 元素打元素護盾的倍率 */
  function shieldMul(shEl, hit) {
    if (!hit) return 0.6;
    if (hit === shEl) return 0.25;
    if (hit === 'wind') return SWIRLABLE.has(shEl) ? 1.5 : 0.6;
    return react(shEl, hit) ? 2 : 0.6;
  }
  /** 怪物外觀 → 元素:屬性型(火 / 冰 / 暗)優先,其他看種族 */
  const FAM_EL = { beast: 'wind', plant: 'grass', ghost: 'thunder', golem: 'ice', dragon: 'fire', fairy: 'water' };
  function skinEl(skin) {
    if (!skin) return null;
    const [fam, kind] = String(skin).split('-');
    if (kind === 'fire') return 'fire';
    if (kind === 'ice') return 'ice';
    if (kind === 'dark') return 'thunder';
    return FAM_EL[fam] || null;
  }
  const L = (zh, en) => (D.L ? D.L(zh, en) : zh);
  const elName = el => (EL[el] ? L(EL[el].name, EL[el].en) : '');
  const rName = r => (R[r] ? L(R[r].name, R[r].en) : '');

  /* ---------------- 怪物:元素 + 首領 / 精英的元素護盾 ---------------- */
  function dressStage(stage) {
    if (!stage || !Array.isArray(stage.waves) || stage._elem) return stage;
    const last = stage.waves.length - 1;
    stage.waves.forEach((w, wi) => (w || []).forEach(e => {
      if (!e) return;
      e.el = e.el || skinEl(e.skin);
      const elite = wi === last && !e.boss;
      if (e.el && (e.boss || elite) && !e.shield && !e.barrier && !e.eshield) e.eshield = { el: e.el, pct: e.boss ? 0.25 : 0.15 };
    }));
    stage._elem = true; return stage;
  }
  const wrapMaker = (obj, key) => {
    const f = obj && obj[key]; if (typeof f !== 'function' || f._elem) return;
    const g = function () { return dressStage(f.apply(this, arguments)); }; g._elem = true;
    for (const k of Object.keys(f)) g[k] = f[k];
    obj[key] = g;
  };

  /* ---------------- Puzzle 引擎(轉珠 / 連線 / 點消) ---------------- */
  function patchPuzzle() {
    const P = D.PZ && D.PZ.Puzzle; if (!P || P.prototype._elemPatched) return;
    const proto = P.prototype; proto._elemPatched = true;
    const off = () => !!D.ELEM_OFF;
    const unitEl = (pz, src) => (src != null && src >= 0 && pz.units[src] ? ORB_EL[pz.units[src].orb] || null : null);

    const spawn = proto._spawn;
    proto._spawn = function (i) {
      spawn.call(this, i);
      if (off()) return;
      for (const e of this.enemies) {
        e.aura = null; e.frozeT = -9;
        e.esh = e.eshield && e.el ? { el: e.eshield.el, left: Math.round(e.maxHp * e.eshield.pct), max: Math.round(e.maxHp * e.eshield.pct) } : null;
      }
    };

    const hit = proto._hit;
    proto._hit = function (ev, e, amount, src, tick) {
      if (off() || !e || !e.alive || amount <= 0 || this._elemInner) return hit.call(this, ev, e, amount, src, tick);
      const el = tick ? null : (src === 'grass' ? 'grass' : unitEl(this, src));
      const realSrc = src === 'grass' ? null : src;
      // 元素護盾:盾沒破之前,傷害只削盾
      if (e.esh && e.esh.left > 0) {
        const cut = Math.max(1, Math.round(amount * shieldMul(e.esh.el, el) * (tick ? 0.5 : 1)));
        e.esh.left = Math.max(0, e.esh.left - cut);
        ev.push({ t: 'esh', e: e.idx, el: e.esh.el, left: e.esh.left, max: e.esh.max, cut, hitEl: el, broke: e.esh.left <= 0 });
        if (e.esh.left <= 0) e.esh = null;
        return 0;
      }
      if (e.vuln && !tick) { amount *= 1 + e.vuln; e.vuln = 0; }
      if (!el) return hit.call(this, ev, e, amount, realSrc, tick);
      const r = react(e.aura && e.aura.el, el);
      if (!r) {
        if (el !== 'wind') { e.aura = { el, turns: 2 }; ev.push({ t: 'aura', e: e.idx, el }); }
        return hit.call(this, ev, e, amount, realSrc, tick);
      }
      const rx = R[r], auraEl = e.aura.el; e.aura = null;
      ev.push({ t: 'react', e: e.idx, r, a: auraEl, b: el });
      const dealt = hit.call(this, ev, e, amount * rx.mult, realSrc, tick);
      this._elemInner = true;
      try {
        if (rx.aoe) for (const o of this.alive.slice()) if (!(o.esh && o.esh.left > 0)) hit.call(this, ev, o, amount * rx.aoe, realSrc, true);
        if (rx.spread) {
          const sp = el === 'wind' ? auraEl : el;
          for (const o of this.alive) if (o !== e && !(o.esh && o.esh.left > 0)) { o.aura = { el: sp, turns: 2 }; ev.push({ t: 'aura', e: o.idx, el: sp }); }
        }
        if (rx.dot && e.alive) e.dots.push({ dmg: Math.max(1, Math.round(amount * rx.dot)), turns: rx.turns, src: realSrc });
        if (rx.freeze && e.alive && this.turn - (e.frozeT | 0) >= 2) { e.frozeT = this.turn; e.cd += 1; e.vuln = rx.vuln; ev.push({ t: 'efreeze', e: e.idx, cd: e.cd }); }
        if (rx.heal && this.hp > 0) this._heal(ev, this.maxHp * rx.heal, null, true);
        if (rx.atkUp && !this.buffs.some(b => b.tag === 'el_bloom')) this.buffs.push({ k: 'atk', who: 'team', val: rx.atkUp, turns: 2, tag: 'el_bloom' });
      } finally { this._elemInner = false; }
      if (e.alive) ev.push({ t: 'aura', e: e.idx, el: null });
      return dealt;
    };

    // 消愛心 = 對目標掛上花元素(在這一手的攻擊之前),所以炎 / 潮角色接著打就會燃花 / 綻放
    const settle = proto._settle;
    proto._settle = function (ev, res, endTurn) {
      if (!off() && res && res.rounds) {
        const hearts = res.rounds.reduce((a, r) => a + r.groups.reduce((s, g) => s + (g.t === D.PZ.HEART ? g.n : 0), 0), 0);
        const tg = hearts > 0 && this._tgt();
        if (tg && !(tg.esh && tg.esh.left > 0)) {
          const r = react(tg.aura && tg.aura.el, 'grass');
          if (!r) { tg.aura = { el: 'grass', turns: 2 }; ev.push({ t: 'aura', e: tg.idx, el: 'grass' }); }
          else this._hit(ev, tg, this.units.reduce((a, u) => a + u.rec, 0) * 0.5, 'grass');
        }
      }
      return settle.call(this, ev, res, endTurn);
    };

    // 回血(愛心)洗掉我方附著;綻放的回血不洗
    const heal = proto._heal;
    proto._heal = function (ev, amount, src, keepAura) {
      const out = heal.call(this, ev, amount, src);
      if (!off() && !keepAura && this.taura && amount > 0) { this.taura = null; ev.push({ t: 'taura', el: null, washed: true }); }
      return out;
    };

    // 怪物攻擊帶元素
    const act = proto._enemyAct;
    proto._enemyAct = function (ev, e) { this._actor = e; try { return act.call(this, ev, e); } finally { this._actor = null; } };
    const teamHit = proto._teamHit;
    proto._teamHit = function (ev, dmg) {
      const e = this._actor, el = !off() && e && e.el;
      if (!el || dmg <= 0) return teamHit.call(this, ev, dmg);
      const r = react(this.taura && this.taura.el, el);
      if (!r) {
        if (el !== 'wind') { this.taura = { el, turns: 2 }; ev.push({ t: 'taura', el }); }
        return teamHit.call(this, ev, dmg);
      }
      const rx = R[r]; this.taura = null;
      ev.push({ t: 'treact', r, e: e.idx });
      ev.push({ t: 'taura', el: null });
      if (rx.freeze) { this.buffs.push({ k: 'time', sec: -1.5, turns: 2, tag: 'el_freeze' }); return teamHit.call(this, ev, dmg); }
      if (rx.dot) { this.edot = { pct: 0.03, turns: rx.turns }; return teamHit.call(this, ev, dmg); }
      return teamHit.call(this, ev, Math.round(dmg * 1.3));
    };

    const endTurn = proto._endTurn;
    proto._endTurn = function (ev, skipEnemies) {
      const out = endTurn.call(this, ev, skipEnemies);
      if (off() || this.result) return out;
      for (const e of this.enemies) if (e.aura && --e.aura.turns <= 0) { e.aura = null; if (e.alive) ev.push({ t: 'aura', e: e.idx, el: null }); }
      if (this.taura && --this.taura.turns <= 0) { this.taura = null; ev.push({ t: 'taura', el: null }); }
      if (this.edot && !skipEnemies) {
        const d = Math.max(1, Math.round(this.maxHp * this.edot.pct)); this.hp = Math.max(0, this.hp - d);
        ev.push({ t: 'edot', dmg: d, hp: this.hp });
        if (--this.edot.turns <= 0) this.edot = null;
        if (this.hp <= 0) { this.result = 'lose'; ev.push({ t: 'end', result: 'lose' }); }
      }
      return out;
    };
  }

  /* ---------------- Battle 引擎(自動戰鬥) ---------------- */
  function patchBattle() {
    const B = D.Battle; if (!B || B.prototype._elemPatched) return;
    const proto = B.prototype; proto._elemPatched = true;
    const AURA_SEC = 5;
    const elOf = u => (!u ? null : u.side === 'A' ? ORB_EL[u.orb] || null : (u.spec && u.spec.el) || null);
    const auraOf = (bt, t) => t.statuses.find(s => s.t === 'el');
    const setAura = (bt, t, el) => {
      t.statuses = t.statuses.filter(s => s.t !== 'el');
      if (el && el !== 'wind') t.statuses.push({ t: 'el', key: 'el_aura', el, dur: AURA_SEC, val: 0, stacks: 1 });
    };
    const dd = proto.dealDamage;
    proto.dealDamage = function (src, t, e, ctx) {
      if (D.ELEM_OFF || !src || !t || !t.alive || !e || e.noElem || e.fam || e.flat != null || src.isSnap) return dd.call(this, src, t, e, ctx);
      const el = elOf(src);
      if (t.spec && t.spec.eshield && !t._eshInit) { t._eshInit = true; t.esh = { el: t.spec.eshield.el, left: Math.round(t.maxHp * t.spec.eshield.pct), max: Math.round(t.maxHp * t.spec.eshield.pct) }; }
      if (t.esh && t.esh.left > 0) {
        const cut = Math.max(1, Math.round(this.atkOf(src) * (e.mult || 1) * shieldMul(t.esh.el, el)));
        t.esh.left = Math.max(0, t.esh.left - cut);
        if (t.esh.left <= 0) { t.esh = null; this.emit({ type: 'text', tgt: t.uid, text: '💥 ' + L('元素護盾破了!', 'Element shield broken!') }); }
        else this.emit({ type: 'dmg', tgt: t.uid, src: src.uid, amount: 0, blocked: true });
        return 0;
      }
      if (t._vuln) { e = Object.assign({}, e, { mult: (e.mult || 1) * (1 + t._vuln) }); t._vuln = 0; }
      if (!el) return dd.call(this, src, t, e, ctx);
      const au = auraOf(this, t), r = react(au && au.el, el);
      if (!r) { setAura(this, t, el); return dd.call(this, src, t, e, ctx); }
      const rx = R[r], auraEl = au.el; setAura(this, t, null);
      this.emit({ type: 'text', tgt: t.uid, text: '✦ ' + rName(r) });
      const dealt = dd.call(this, src, t, Object.assign({}, e, { mult: (e.mult || 1) * rx.mult }), ctx);
      const sub = { mult: (e.mult || 1), noCrit: true, noElem: true };
      if (rx.aoe) for (const o of this.friends(t).slice()) if (o.alive && !(o.esh && o.esh.left > 0)) dd.call(this, src, o, Object.assign({}, sub, { mult: sub.mult * rx.aoe }), ctx);
      if (rx.spread) { const sp = el === 'wind' ? auraEl : el; for (const o of this.friends(t)) if (o !== t && o.alive && !(o.esh && o.esh.left > 0)) setAura(this, o, sp); }
      if (rx.dot && t.alive) this.applyStatus(src, t, { t: 'dot', key: 'el_' + r, mult: rx.dot * 0.6, dur: rx.turns * 2 });
      if (rx.freeze && t.alive) { this.applyStatus(src, t, { t: 'stop', key: 'el_freeze', dur: 2 }); t._vuln = rx.vuln; }
      if (rx.heal) { const fr = this.friends(src).filter(x => x.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (fr) this.heal(src, fr, fr.maxHp * 0.05, { kind: 'bloom' }); if (rx.atkUp) for (const a of this.friends(src)) if (a.alive) this.applyStatus(src, a, { t: 'atkup', key: 'el_bloom', val: rx.atkUp, dur: 2, name: rName('bloom') }); }
      return dealt;
    };
  }

  /* ---------------- 顯示(轉珠 UI 叫這些;自動戰鬥 UI 用 badge) ---------------- */
  const ui = {
    badge(el) { return EL[el] ? `<i class="el-aura el-${el}" title="${elName(el)}">${EL[el].icon}</i>` : ''; },
    shBadge(sh) { return sh && sh.left > 0 ? `<i class="el-sh el-${sh.el}">${EL[sh.el].icon}${Math.ceil(sh.left / Math.max(1, sh.max) * 100)}%</i>` : ''; },
    /** 敵人卡上的附著 / 元素護盾(轉珠) */
    setEnemy(card, aura, esh) {
      if (!card) return;
      let a = card.querySelector(':scope > .el-aura'), s = card.querySelector(':scope > .el-sh');
      if (aura && EL[aura]) { if (!a) { a = document.createElement('i'); card.appendChild(a); } a.className = 'el-aura el-' + aura; a.textContent = EL[aura].icon; }
      else if (a) a.remove();
      if (esh && esh.left > 0) {
        if (!s) { s = document.createElement('i'); card.appendChild(s); }
        s.className = 'el-sh el-' + esh.el; s.style.setProperty('--p', Math.max(0, esh.left / Math.max(1, esh.max)));
        s.innerHTML = `<b>${EL[esh.el].icon} ${elName(esh.el)}${L('盾', ' shield')}</b>`;
      } else if (s) s.remove();
    },
    setTeam(hpEl, aura) {
      if (!hpEl) return;
      let a = hpEl.querySelector(':scope > .el-aura');
      if (aura && EL[aura]) { if (!a) { a = document.createElement('i'); hpEl.appendChild(a); } a.className = 'el-aura el-' + aura; a.textContent = EL[aura].icon; }
      else if (a) a.remove();
    },
    syncAll(P, eCard) { if (!P) return; for (const e of P.enemies) ui.setEnemy(eCard(e.idx), e.alive && e.aura && e.aura.el, e.alive && e.esh); },
    helpHTML() {
      const e = k => `${EL[k].icon}${elName(k)}`;
      const rows = [['steam', 'fire', 'water', L('這一下 ×1.5', 'this hit ×1.5')], ['melt', 'fire', 'ice', L('這一下 ×1.5', 'this hit ×1.5')],
        ['blast', 'fire', 'thunder', L('全體敵人追加 35%', '+35% to every enemy')], ['freeze', 'water', 'ice', L('敵人行動延後 1 回合,下一次受傷 +20%', 'enemy acts 1 turn later and takes +20% next')],
        ['shock', 'water', 'thunder', L('2 回合持續傷害', 'damage over 2 turns')], ['swirl', 'wind', 'fire', L('風 + 炎/潮/雷/霜:元素擴散到其他敵人、全體追加 25%', 'Wind + Flame/Tide/Thunder/Frost: spreads to the others, +25% to all')],
        ['blaze', 'grass', 'fire', L('3 回合持續傷害', 'damage over 3 turns')], ['bloom', 'grass', 'water', L('這一下 ×1.3、隊伍回復 3%、下回合攻擊 +10%', 'this hit ×1.3, team heals 3%, +10% attack next turn')]];
      return `<div class="skill"><h4>✦ ${L('元素反應', 'Element reactions')}</h4>
        <p>${L('珠子 = 元素:♦炎 ✦潮 ☾雷 ♣風 ♠霜,消 ♥ 愛心會對目標掛上花。打中敵人會留下元素(頭上的小圖示),下一種元素打上去就起反應。', 'Orbs are elements: ♦Flame ✦Tide ☾Thunder ♣Wind ♠Frost; clearing ♥ hearts puts Bloom on the target. A hit leaves its element on the enemy (the small icon); the next element sets off a reaction.')}</p>
        ${rows.map(([r, a, b, t]) => `<p><b>${rName(r)}</b> ${e(a)} + ${e(b)}:${t}</p>`).join('')}
        <p>${L('首領 / 精英帶元素護盾:盾破前打不到生命。能跟盾起反應的元素打盾 ×2,同元素只有 ×0.25。怪物的攻擊也帶元素,消愛心回血可以洗掉。', 'Bosses and elites carry an element shield: no HP damage until it breaks. Reacting elements hit it ×2, the same element only ×0.25. Monster attacks carry elements too; healing with hearts washes them off.')}</p></div>`;
    },
    reactText(r) { return '✦ ' + rName(r); },
    teamReactText(r) { const x = R[r]; return '⚠ ' + rName(r) + (x && x.freeze ? L(' 時間 -1.5 秒', ' time -1.5s') : x && x.dot ? L(' 持續傷害', ' damage over time') : ' ×1.3'); }
  };

  const CSS = `
  .el-aura{position:absolute;z-index:6;top:4px;left:50%;transform:translateX(-50%);width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
    font-style:normal;font-size:13px;line-height:1;background:radial-gradient(circle at 40% 35%,#fff8,transparent 60%),var(--elc,#4ea8ff);
    box-shadow:0 0 0 1.5px #ffe6b0,0 0 10px var(--elc,#4ea8ff);pointer-events:none;animation:elPulse 1.6s ease-in-out infinite}
  .el-fire{--elc:#ff6a4d}.el-water{--elc:#4ea8ff}.el-thunder{--elc:#e9b53a}.el-wind{--elc:#55c9ad}.el-ice{--elc:#8cc8f5}.el-grass{--elc:#ff8fc0}
  @keyframes elPulse{50%{box-shadow:0 0 0 1.5px #ffe6b0,0 0 16px var(--elc)}}
  .el-sh{position:absolute;z-index:6;left:6px;right:6px;bottom:30px;height:16px;border-radius:9px;overflow:hidden;font-style:normal;pointer-events:none;
    background:#08142fcc;box-shadow:0 0 0 1px #ffe6b0,0 0 8px var(--elc)}
  .el-sh::before{content:"";position:absolute;inset:0;width:calc(var(--p,1)*100%);background:linear-gradient(90deg,var(--elc),#fff8);opacity:.85;transition:width .25s}
  .el-sh b{position:relative;display:block;text-align:center;font-size:10px;line-height:16px;color:#fff;text-shadow:0 1px 2px #000;font-weight:900;white-space:nowrap}
  #pz-hp{position:relative}
  #pz-hp > .el-aura{top:50%;left:auto;right:6px;transform:translateY(-50%)}
  .tags .el-aura,.tags .el-sh{position:static;transform:none;display:inline-grid;width:auto;min-width:18px;height:18px;padding:0 4px;border-radius:9px;font-size:11px;animation:none}
  .tags .el-sh{display:inline-block;color:#fff;line-height:18px;bottom:auto}
  `;
  function addCss() { if (document.getElementById('el-css')) return; const s = document.createElement('style'); s.id = 'el-css'; s.textContent = CSS; document.head.appendChild(s); }

  D.Elem = { EL, R, ORB_EL, react, shieldMul, skinEl, dressStage, ui, elName, rName };
  function init() {
    wrapMaker(D, 'makeStage'); if (D.PZ) wrapMaker(D.PZ, 'makePuzzleStage');
    if (D.Tower && D.Tower.make && !D.Tower.make._elem) { const mk = D.Tower.make; const g = function () { return dressStage(mk.apply(this, arguments)); }; g._elem = true; D.Tower.make = g; }
    patchPuzzle(); patchBattle();
    if (typeof document !== 'undefined') addCss();
  }
  init();
  if (typeof document !== 'undefined' && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
})();
