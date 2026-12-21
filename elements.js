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
    shock: { name: '月漣', en: 'Ripple', mult: 1, dot: 0.15, turns: 2 },
    swirl: { name: '夢旋', en: 'Whirl', mult: 1, aoe: 0.25, spread: true },
    blaze: { name: '玫焰', en: 'Rosefire', mult: 1, dot: 0.12, turns: 3 },
    bloom: { name: '花香', en: 'Blossom', mult: 1.0, heal: 0.03, atkUp: 0.10 }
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
    const force = D.Elem && D.Elem._force;
    if (force) stage.waves.forEach(w => (w || []).forEach(e => { if (e) e.el = force; }));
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


  /* ---------------- 裝備:元素套裝、反應傷害副屬性、通用套裝的反應效果(2026-12-21) ----------------
   * 元素套裝 2 件:穿的人是這個元素 → 自身傷害 +15%(花套:回復力 +20%);4 件:自身觸發、有這個元素參與的反應效果 +40%
   *   (花套 4 件:隊伍裡有人穿就算,因為花是消愛心掛上的)。
   * 反應效果 +X%:倍率的「多出來的部分」、追加傷害、持續傷害、回復、糖封易傷、花香攻擊都 ×(1 + X)。
   * 通用套裝 4 件順便加一條反應效果:月影=觸發反應也加攻、赤焰=玫焰/月漣持續傷害 +30%、星月=反應效果 +20%、
   *   薔薇=受到怪物元素反應傷害 -30%、幻蝶=糖封多延後 1 回合、白茶=花香回復 ×2。 */
  const SET_OF_EL = { fire: 'elFire', water: 'elWater', thunder: 'elThunder', wind: 'elWind', ice: 'elIce', grass: 'elGrass' };
  const sbOf = u => (u && (u.setBonuses || (u.spec && u.spec.setBonuses))) || {};
  const rdOf = u => (u && (u.reactDmg != null ? u.reactDmg : u.spec && u.spec.reactDmg)) || 0;
  function ownElBoost(u, el) { const k = SET_OF_EL[el]; return k && k !== 'elGrass' && sbOf(u)[k + '2'] ? 1.2 : 1; }
  /** 反應效果加成:u = 觸發的角色(花 = null),team = 我方全部,a / b = 參與的兩個元素 */
  function hasEl4(u, a, b, team) {
    return [a, b].some(el => { const k = SET_OF_EL[el]; return k && (k === 'elGrass' ? (team || []).some(x => sbOf(x).elGrass4) : sbOf(u)[k + '4']); });
  }
  function reactPower(u, team, a, b) {
    let p = 1 + rdOf(u);
    const sb = sbOf(u);
    for (const el of [a, b]) { const k = SET_OF_EL[el]; if (!k) continue; if (k === 'elGrass' ? (team || []).some(x => sbOf(x).elGrass4) : sb[k + '4']) { p += 0.8; break; } }
    if (sb.starmetal4) p += 0.2;
    return p;
  }
  function scaled(rx, p, u, team) {
    const o = Object.assign({}, rx);
    if (o.mult > 1) o.mult = 1 + (o.mult - 1) * p;
    if (o.aoe) o.aoe *= p; if (o.dot) o.dot *= p * (sbOf(u).ember4 ? 1.15 : 1); if (o.heal) o.heal *= p * ((team || []).some(x => sbOf(x).whiteTea4) ? 2 : 1);
    if (o.vuln) o.vuln *= p; if (o.atkUp) o.atkUp *= p;
    o.delay = 1; if (o.vuln && sbOf(u).butterfly4) o.vuln *= 2;   // 幻蝶 4 件:糖封的易傷加倍(原本是多延後 1 回合,點消太強)
    return o;
  }
  /* 元素平衡修正(2026-12-21):加入元素反應後重新模擬,偏離太多的角色調整攻擊 / 生命(技能傷害、回復跟著攻擊走)。
   * 潮元素能配炎(沸茶)、霜(糖封)、雷(月漣)、愛心的花(花香)四種反應,最吃香;純靠特定隊友的角色(引爆、治療)變弱。 */
  const TUNE0 = { violetring: { atk: 0.9 }, bouquet: { atk: 0.85 }, hanatati: { atk: 2.2, hp: 1.4, auto: { atk: 3.5 }, puzzle: { atk: 1.88 }, chain: { atk: 2.5 }, tap: { atk: 4.22, hp: 1.5 } }, butterfly: { atk: 1.3, hp: 1.2 }, mushroom: { atk: 1.2 }, crimson: { atk: 1.2 }, moon: { atk: 1.2, hp: 1.3, puzzle: { atk: 1.5 }, chain: { atk: 2.76, hp: 2.1 }, tap: { atk: 1.76, hp: 1.5 } }, dreameater: { atk: 1.3 }, glassbox: { atk: 1.2 }, rosegoth: { atk: 1.1 }, witch: { atk: 1.1 }, xingyu: { atk: 1.1 }, bookstore: { atk: 1.1 }, petalboy: { atk: 1.1 }, lovesick: { atk: 1.1 }, qiqi: { auto: { atk: 2.25 }, tap: { atk: 2.19, hp: 1.5 } }, qqxmas: { atk: 1.25, auto: { atk: 1.63 }, tap: { atk: 1.4, hp: 1.5 }, chain: { atk: 1.2 } }, yanran: { puzzle: { atk: 3.62 }, chain: { atk: 2.77 }, tap: { atk: 2.9, hp: 1.95 } }, stardeer: { auto: { atk: 2.08 }, puzzle: { atk: 1.6 }, tap: { atk: 2.3, hp: 1.5 }, chain: { atk: 1.1 } }, bluerose: { puzzle: { atk: 3.43 }, chain: { atk: 5.03, hp: 1.5 }, tap: { atk: 3.09, hp: 1.5 }, auto: { atk: 1.1 } }, tita: { atk: 1.2, puzzle: { atk: 2.34 }, chain: { atk: 2.16 }, tap: { atk: 3.44, hp: 1.8 } }, alice: { puzzle: { atk: 2.02 }, chain: { atk: 2.11 }, tap: { atk: 1.44, hp: 1.5 } }, clockgoth: { atk: 1.15 } };   // 2026-12-21 UR 上修到 T0/T1(各模式分開調);延遲改成 2 回合一次後再調一次   // 2026-12-21 UR 上修到 T0/T1(各模式分開調)   // 2026-12-21 UR 上修到 T0/T1(各模式分開調)
  const tuneOf = id => (D.ELEM_TUNE || TUNE0)[id];
  /** 各模式的係數 = 共通 × 該模式(例如 { atk: 1.2, chain: { atk: 1.5 } } 在連線是 ×1.8) */
  function tuneMode(id, mode) {
    const t = tuneOf(id); if (!t) return null;
    const m = t[mode] || {};
    return { atk: (t.atk || 1) * (m.atk || 1), hp: (t.hp || 1) * (m.hp || 1) };
  }
  function patchUnits() {
    if (D.PZ && D.PZ.pzUnit && !D.PZ.pzUnit._elem) {
      const f = D.PZ.pzUnit;
      const g = function (c, lv, star, sk, bt, eq) { const u = f.apply(this, arguments); const tn = tuneMode(c && c.id, arguments[6] || 'puzzle'); if (tn && !D.ELEM_OFF) { if (tn.atk !== 1) { u.atk = Math.round(u.atk * tn.atk); if (u.rec) u.rec = Math.round(u.rec * tn.atk); } if (tn.hp !== 1) u.maxHp = Math.round(u.maxHp * tn.hp); } u.reactDmg = (eq && eq.reactDmg) || 0; if (u.setBonuses && u.setBonuses.elGrass2) u.rec = Math.round(u.rec * 1.2); return u; };
      g._elem = true; D.PZ.pzUnit = g;
    }
    if (D.unitSpec && !D.unitSpec._elem) {
      const f = D.unitSpec;
      const g = function (c, lv, star, sk, bt, eq) { const s = f.apply(this, arguments); const tn = tuneMode(c && c.id, 'auto'); if (tn && !D.ELEM_OFF) { if (tn.atk !== 1) s.atk = Math.round(s.atk * tn.atk); if (tn.hp !== 1) s.maxHp = Math.round(s.maxHp * tn.hp); } s.reactDmg = (eq && eq.reactDmg) || 0; if (s.setBonuses && s.setBonuses.elGrass2) s.healingBonus = (s.healingBonus || 0) + 0.2; return s; };
      g._elem = true; D.unitSpec = g;
    }
  }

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
      const su = realSrc != null && realSrc >= 0 ? this.units[realSrc] : null;
      if (su && el) amount *= ownElBoost(su, el);
      if (!el) return hit.call(this, ev, e, amount, realSrc, tick);
      const r = react(e.aura && e.aura.el, el);
      if (!r) {
        if (el !== 'wind') { e.aura = { el, turns: 2 }; ev.push({ t: 'aura', e: e.idx, el }); }
        return hit.call(this, ev, e, amount, realSrc, tick);
      }
      const auraEl = e.aura.el, rx = scaled(R[r], reactPower(su, this.units, auraEl, el), su, this.units); e.aura = null;
      ev.push({ t: 'react', e: e.idx, r, a: auraEl, b: el });
      if (su && sbOf(su).moonflower4 && !this.buffs.some(b => b.tag === 'mf4' && b.who === su.idx)) this.buffs.push({ k: 'atk', who: su.idx, val: 0.10, turns: 2, tag: 'mf4' });
      if (su && hasEl4(su, auraEl, el, this.units) && !this.buffs.some(b => b.tag === 'el4team')) this.buffs.push({ k: 'atk', who: 'team', val: 0.10, turns: 2, tag: 'el4team' });   // 元素套裝 4 件:觸發反應時全隊下一回合攻擊 +10%
      const dealt = hit.call(this, ev, e, amount * rx.mult, realSrc, tick);
      this._elemInner = true;
      try {
        if (rx.aoe) for (const o of this.alive.slice()) if (!(o.esh && o.esh.left > 0)) hit.call(this, ev, o, amount * rx.aoe, realSrc, true);
        if (rx.spread) {
          const sp = el === 'wind' ? auraEl : el;
          for (const o of this.alive) if (o !== e && !(o.esh && o.esh.left > 0)) { o.aura = { el: sp, turns: 2 }; ev.push({ t: 'aura', e: o.idx, el: sp }); }
        }
        if (rx.dot && e.alive) { e.dots = e.dots.filter(d => !d.el); e.dots.push({ dmg: Math.max(1, Math.round(amount * rx.dot)), turns: rx.turns, src: realSrc, el: r }); }   // 反應的持續傷害只留一層(新的蓋掉舊的)
        if (rx.freeze && e.alive && this.turn - (e.frozeT | 0) >= 2) { e.frozeT = this.turn; if (e.cd <= 2 && this.turn - (e.dlyT == null ? -9 : e.dlyT) >= 2) { e.cd += rx.delay; e.dlyT = this.turn; }   /* 已經被延後很久的敵人不再疊加(避免控場角色 + 糖封把敵人鎖死) */ e.vuln = rx.vuln; ev.push({ t: 'efreeze', e: e.idx, cd: e.cd }); }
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
      return teamHit.call(this, ev, Math.round(dmg * 1.3 * (this.units.some(u => sbOf(u).rose4) ? 0.7 : 1)));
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
      if (el && src.side === 'A' && ownElBoost(src, el) > 1) e = Object.assign({}, e, { mult: (e.mult || 1) * ownElBoost(src, el) });
      if (!el) return dd.call(this, src, t, e, ctx);
      const au = auraOf(this, t), r = react(au && au.el, el);
      if (!r) { setAura(this, t, el); return dd.call(this, src, t, e, ctx); }
      const auraEl = au.el, team = src.side === 'A' ? this.friends(src) : [], rx = src.side === 'A' ? scaled(R[r], reactPower(src, team, auraEl, el), src, team) : Object.assign({ delay: 1 }, R[r]); setAura(this, t, null);
      if (src.side === 'A' && hasEl4(src, auraEl, el, team)) for (const a of team) if (a.alive) this.applyStatus(src, a, { t: 'atkup', key: 'el4team', val: 0.10, dur: 2, name: L('元素共鳴', 'Resonance') });
      if (src.side === 'A' && sbOf(src).moonflower4) this.applyStatus(src, src, { t: 'atkup', key: 'mf4_react', val: 0.10, dur: 4, name: '月影花冠' });
      this.emit({ type: 'text', tgt: t.uid, text: '✦ ' + rName(r) }); if (src.side === 'A') markSeen(r);
      const dealt = dd.call(this, src, t, Object.assign({}, e, { mult: (e.mult || 1) * rx.mult }), ctx);
      const sub = { mult: (e.mult || 1), noCrit: true, noElem: true };
      if (rx.aoe) for (const o of this.friends(t).slice()) if (o.alive && !(o.esh && o.esh.left > 0)) dd.call(this, src, o, Object.assign({}, sub, { mult: sub.mult * rx.aoe }), ctx);
      if (rx.spread) { const sp = el === 'wind' ? auraEl : el; for (const o of this.friends(t)) if (o !== t && o.alive && !(o.esh && o.esh.left > 0)) setAura(this, o, sp); }
      if (rx.dot && t.alive) this.applyStatus(src, t, { t: 'dot', key: 'el_' + r, mult: rx.dot * 0.6, dur: rx.turns * 2 });
      if (rx.freeze && t.alive) { this.applyStatus(src, t, { t: 'stop', key: 'el_freeze', dur: 2 * rx.delay }); t._vuln = rx.vuln; }
      if (rx.heal) { const fr = this.friends(src).filter(x => x.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (fr) this.heal(src, fr, fr.maxHp * 0.05 * (rx.heal / R.bloom.heal), { kind: 'bloom' }); if (rx.atkUp) for (const a of this.friends(src)) if (a.alive) this.applyStatus(src, a, { t: 'atkup', key: 'el_bloom', val: rx.atkUp, dur: 2, name: rName('bloom') }); }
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
  function addCss() { if (document.getElementById('el-css')) return; const s = document.createElement('style'); s.id = 'el-css'; s.textContent = CSS + GUIDE_CSS; document.head.appendChild(s); }


  /* ---------------- 元素反應指南(科普頁):圖鑑入口 + 戰鬥「敵情」裡的按鈕 ---------------- */
  const BADGE_IMG = { fire: 'el-red', water: 'el-blue', thunder: 'el-gold', wind: 'el-purple', ice: 'el-dark', grass: 'el-heart' };
  const ORB_TXT = { fire: '♦ 紅珠', water: '✦ 藍珠', thunder: '☾ 金珠', wind: '♣ 紫珠', ice: '♠ 暗珠', grass: '♥ 愛心' };
  const EL_TXT = {
    fire: ['熱情的火焰,跟潮、霜、雷、花都能起反應,是最好搭的元素。', 'Passionate flame; reacts with Tide, Frost, Thunder and Bloom.'],
    water: ['溫柔的茶水,配炎沸騰、配霜封住、配雷起漣漪。', 'Gentle tea; boils with Flame, seals with Frost, ripples with Thunder.'],
    thunder: ['月光下的雷電,配炎炸煙花、配潮泛漣漪。', 'Moonlit thunder; fireworks with Flame, ripples with Tide.'],
    wind: ['夢之風不會留下元素,但能把別的元素捲起來吹向全體。', 'Dream wind leaves nothing behind but whirls other elements onto everyone.'],
    ice: ['冰糖般的霜,配炎融化、配潮封住敵人。', 'Sugar frost; glazes with Flame, seals with Tide.'],
    grass: ['消愛心時掛上的花香,配炎燒成玫焰、配潮泡成花茶。', 'Bloom from cleared hearts; Rosefire with Flame, Blossom with Tide.']
  };
  const RX_TXT = {
    steam: ['這一下 ×1.5', '熱茶遇上茶水,咕嘟一聲沸騰。', 'this hit ×1.5', 'Hot tea meets tea: it boils over.'],
    melt: ['這一下 ×1.5', '火焰把糖霜融成甜漿。', 'this hit ×1.5', 'Flame melts the sugar frost into syrup.'],
    blast: ['全體敵人追加 35% 傷害', '雷光點燃火藥,茶會上空炸開煙花。', '+35% damage to every enemy', 'Thunder lights the powder: fireworks over the party.'],
    freeze: ['敵人行動延後 1 回合,下一次受傷 +20%', '冰糖把對手封在甜甜的殼裡。', 'enemy acts 1 turn later, takes +20% next', 'Sugar seals the foe in a sweet shell.'],
    shock: ['2 回合持續傷害(每回合 25%)', '月光雷電在水面泛起漣漪。', 'damage over 2 turns (25% each)', 'Moon thunder ripples across the water.'],
    swirl: ['元素擴散到其他敵人,全體追加 25%', '夢之風捲起元素,吹向所有敵人。', 'spreads the element to the others, +25% to all', 'The dream wind carries the element to everyone.'],
    blaze: ['3 回合持續傷害(每回合 20%)', '玫瑰花瓣著火,慢慢燃燒。', 'damage over 3 turns (20% each)', 'Rose petals catch fire and smoulder.'],
    bloom: ['這一下 ×1.3、隊伍回復 3%、下回合攻擊 +10%', '花茶泡開,香氣讓隊伍打起精神。', 'this hit ×1.3, team heals 3%, +10% attack next turn', 'Flower tea steeps; the scent lifts the team.']
  };
  const RX_PAIR = { steam: ['fire', 'water'], melt: ['fire', 'ice'], blast: ['fire', 'thunder'], freeze: ['water', 'ice'], shock: ['water', 'thunder'], swirl: ['wind', 'fire'], blaze: ['grass', 'fire'], bloom: ['grass', 'water'] };
  const badgeImg = (el, cls) => `<img class="eg-b ${cls || ''}" src="assets/ui/moon/${BADGE_IMG[el]}.webp?v=4" alt="${elName(el)}">`;
  function seen() { try { return (D.Game && D.Game.s && D.Game.s.elemSeen) || {}; } catch (e) { return {}; } }
  function markSeen(r) { try { const s = D.Game && D.Game.s; if (!s) return; s.elemSeen = s.elemSeen || {}; s.elemSeen[r] = (s.elemSeen[r] || 0) + 1; } catch (e) { /* ignore */ } }
  function guideHTML() {
    const sn = seen(), found = Object.keys(R).filter(r => sn[r] > 0).length;
    const els = ORB_EL.map(el => `<div class="eg-el">${badgeImg(el)}<b>${elName(el)}</b><small>${ORB_TXT[el]}</small><p>${L(EL_TXT[el][0], EL_TXT[el][1])}</p></div>`).join('');
    const rxs = Object.keys(R).map(r => {
      const [a, b] = RX_PAIR[r], t = RX_TXT[r], n = sn[r] || 0;
      const pair = r === 'swirl' ? `${badgeImg('wind')}<i>+</i><span class="eg-any">${['fire', 'water', 'thunder', 'ice'].map(x => badgeImg(x, 'sm')).join('')}</span>` : `${badgeImg(a)}<i>+</i>${badgeImg(b)}`;
      return `<div class="eg-rx${n ? '' : ' new'}"><div class="eg-pair">${pair}</div><div class="eg-txt"><h5>${rName(r)}${n ? `<em>${L('觸發過', 'seen')} ${n}</em>` : `<em class="no">${L('還沒觸發', 'not yet')}</em>`}</h5><b>${L(t[0], t[2])}</b><small>${L(t[1], t[3])}</small></div></div>`;
    }).join('');
    const order = ORB_EL;
    const grid = `<table class="eg-grid"><tr><th></th>${order.map(x => `<th>${badgeImg(x, 'sm')}</th>`).join('')}</tr>${order.map(a => `<tr><th>${badgeImg(a, 'sm')}</th>${order.map(b => { const r = react(a, b); return `<td class="${r ? 'y' : ''}">${r ? rName(r) : a === b ? '·' : ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
    return `<div class="eg">
      <h3 class="pick-title">✦ ${L('元素反應指南', 'Element reactions')}</h3>
      <p class="eg-lead">${L(`珠子就是元素。打中敵人會在牠頭上留下元素的小圖示,<b>換另一種元素再打</b>就會起反應。已發現 ${found} / 8 種反應。`, `Orbs are elements. A hit leaves its element on the enemy (the small icon); <b>hit it with another element</b> to set off a reaction. Found ${found} / 8.`)}</p>
      <h4>${L('六種元素', 'Six elements')}</h4><div class="eg-els">${els}</div>
      <h4>${L('八種反應', 'Eight reactions')}</h4><div class="eg-rxs">${rxs}</div>
      <h4>${L('反應表', 'Reaction chart')}</h4>${grid}<p class="eg-note">${L('左邊 = 已經在敵人身上的元素,上面 = 打過去的元素。', 'Left: the element already on the enemy · top: the element you hit with.')}</p>
      <h4>${L('戰鬥小技巧', 'Tips')}</h4>
      <ul class="eg-tips">
        <li>${L('隊伍放兩種會反應的屬性(例如 ♦ 炎 + ✦ 潮),同一手一起消,就會一直觸發沸茶。', 'Pair two reacting elements in the team (e.g. ♦ Flame + ✦ Tide) and clear them together to keep brewing.')}</li>
        <li>${L('消 ♥ 愛心會先替目標掛上花,接著炎、潮角色打下去就是玫焰、花香。', 'Clearing ♥ hearts puts Bloom on the target first, so Flame and Tide hits turn into Rosefire and Blossom.')}</li>
        <li>${L('首領和精英有元素護盾:盾破前打不到血。用能跟盾起反應的元素打 ×2,同元素只有 ×0.25。', 'Bosses and elites carry an element shield: no HP damage until it breaks. Reacting elements hit it ×2, the same element only ×0.25.')}</li>
        <li>${L('怪物的攻擊也帶元素,會留在隊伍血條上;再被能反應的元素打到會更痛。消愛心回血可以洗掉。', 'Monster attacks leave their element on your HP bar; a reacting hit hurts more. Healing with hearts washes it off.')}</li>
        <li>${L('戰鬥中點「敵情」可以看每隻怪的元素和護盾。', 'Tap “Enemy info” in battle to see each enemy’s element and shield.')}</li>
      </ul></div>`;
  }
  const GUIDE_CSS = `
  .eg h4{margin:14px 2px 6px;color:#ffe3a3;font-size:15px;letter-spacing:.1em}
  .eg-lead{margin:4px 2px 2px;color:#e6efff;line-height:1.6}
  .eg-b{width:34px;height:34px;object-fit:contain;filter:drop-shadow(0 1px 2px #0009);vertical-align:middle}
  .eg-b.sm{width:22px;height:22px}
  .eg-els{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .eg-el{background:rgba(120,165,255,.08);border-radius:12px;padding:8px 10px;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center}
  .eg-el .eg-b{grid-row:span 2;width:40px;height:40px}
  .eg-el b{font-size:16px;color:#fff3da}.eg-el small{color:#a9c4ef}
  .eg-el p{grid-column:1/-1;margin:6px 0 0;font-size:12px;line-height:1.5;color:#d6e4ff}
  .eg-rxs{display:grid;gap:8px}
  .eg-rx{display:flex;gap:10px;align-items:center;background:rgba(120,165,255,.08);border-radius:12px;padding:8px 10px}
  .eg-rx.new{opacity:.85}
  .eg-pair{display:flex;align-items:center;gap:2px;flex:0 0 auto}
  .eg-pair i{font-style:normal;color:#ffe3a3;font-weight:900;margin:0 1px}
  .eg-any{display:grid;grid-template-columns:repeat(2,22px);gap:1px}
  .eg-txt{flex:1;min-width:0}
  .eg-txt h5{margin:0;font-size:17px;color:#ffe7a8;letter-spacing:.15em;display:flex;align-items:center;gap:8px}
  .eg-txt h5 em{font-style:normal;font-size:10px;letter-spacing:0;color:#bfe9c9;background:rgba(80,200,120,.15);border-radius:8px;padding:1px 6px}
  .eg-txt h5 em.no{color:#c9d5ee;background:rgba(255,255,255,.08)}
  .eg-txt b{display:block;font-size:13px;color:#fff;margin-top:2px}
  .eg-txt small{display:block;color:#a9c4ef;font-size:11.5px;margin-top:2px}
  .eg-grid{width:100%;border-collapse:separate;border-spacing:2px;font-size:11px;text-align:center}
  .eg-grid th{padding:2px}
  .eg-grid td{background:rgba(255,255,255,.04);border-radius:6px;height:26px;color:#7f93b8}
  .eg-grid td.y{background:rgba(232,194,122,.16);color:#ffe7a8;font-weight:900}
  .eg-note{font-size:11px;color:#a9c4ef;margin:4px 2px}
  .eg-tips{margin:0;padding-left:18px;color:#e2ecff;font-size:13px;line-height:1.6}
  .eg-tips li{margin:3px 0}
  .el-guide-entry{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0}
  `;
  function hookGuide() {
    const UI = D.UI; if (!UI || UI._elemGuide) return;
    UI._elemGuide = true;
    UI.elemGuideHTML = guideHTML;
    if (UI.ACT) UI.ACT.elemguide = () => UI.sheet(guideHTML());
    const prev = UI.RENDER && UI.RENDER.dex;
    if (typeof prev === 'function') {
      UI.RENDER.dex = function () {
        const r = prev.apply(this, arguments);
        const scr = document.querySelector('#s-dex .scroll');
        if (scr && !scr.querySelector('.el-guide-entry')) {
          const n = Object.keys(R).filter(k => seen()[k] > 0).length;
          const html = `<button type="button" class="btn el-guide-entry" data-act="elemguide">${badgeImg('fire', 'sm')}${badgeImg('water', 'sm')}<span style="flex:1;text-align:left"><b>✦ ${L('元素反應指南', 'Element reactions')}</b><br><small>${L('已發現', 'Found')} ${n} / 8</small></span><span>›</span></button>`;
          const mon = scr.querySelector('.mon-entry');
          if (mon) mon.insertAdjacentHTML('afterend', html); else scr.insertAdjacentHTML('afterbegin', html);
        }
        return r;
      };
    }
  }

  D.Elem = { EL, R, ORB_EL, react, shieldMul, skinEl, dressStage, ui, elName, rName, guideHTML, markSeen, reactPower, SET_OF_EL };
  function init() {
    wrapMaker(D, 'makeStage'); if (D.PZ) wrapMaker(D.PZ, 'makePuzzleStage');
    if (D.Tower && D.Tower.make && !D.Tower.make._elem) { const mk = D.Tower.make; const g = function () { return dressStage(mk.apply(this, arguments)); }; g._elem = true; D.Tower.make = g; }
    patchUnits(); patchPuzzle(); patchBattle(); hookGuide();
    const Gm = D.Game;
    if (Gm) for (const k of ['makePuzzle', 'makeBattle']) if (typeof Gm[k] === 'function' && !Gm[k]._elem) {
      const f = Gm[k]; const g = function (n, ev) { D.Elem._force = ev && ev.dgEl ? ev.dgEl : null; try { return f.apply(this, arguments); } finally { D.Elem._force = null; } }; g._elem = true; Gm[k] = g;
    }
    if (typeof document !== 'undefined') addCss();
  }
  init();
  if (typeof document !== 'undefined' && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
})();
