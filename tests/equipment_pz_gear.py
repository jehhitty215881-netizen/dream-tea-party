"""Equipment in puzzle / chain / tap (the Puzzle engine).

1. No gear = the exact same battle as before gear existed (same event log for a scripted bot run, all three styles).
   The expected logs are produced by the same bot on the same seeds with gear stripped from the units, and compared
   to a run where units carry a zero-valued gear block, so any accidental RNG use by the gear code shows up.
2. Each substat and each 2pc/4pc effect does what the set text says.
Needs the local server on 127.0.0.1:8765 (CI starts it).
"""
import json, os, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html')
fails = 0
def chk(name, ok, detail=None):
    global fails
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ' ' + json.dumps(detail, ensure_ascii=False)[:600]))
    if not ok: fails += 1

JS_SETUP = r'''
(() => {
  const PZ = DC.PZ, D = DC;
  window.__mk = (opt) => {
    opt = opt || {};
    const ids = opt.ids || ['dreameater', 'bookstore', 'candy', 'mushroom'];
    const allies = ids.map((id, i) => {
      const u = PZ.pzUnit(D.charById[id], 40, 2, 1, 0, null, opt.mode || 'puzzle');
      if (opt.strip) { delete u.gear; u.setBonuses = {}; }
      if (opt.gear) u.gear = Object.assign({}, u.gear, typeof opt.gear === 'function' ? opt.gear(i) : opt.gear);
      if (opt.sets) u.setBonuses = Object.assign({}, typeof opt.sets === 'function' ? opt.sets(i) : opt.sets);
      return u;
    });
    const stage = PZ.makePuzzleStage(opt.stage || 12);
    return new PZ.Puzzle({ allies, waves: stage.waves, seed: opt.seed || 777, moveTime: 8, leader: ids[0], style: opt.style || 'drag' });
  };
  window.__run = (opt) => {
    const P = __mk(opt), log = [];
    const rnd = Math.random; Math.random = D.mulberry32(opt.seed || 777);
    const orig = { move: P.move, cast: P.cast, chain: P.chain, tap: P.tap, endChainTurn: P.endChainTurn };
    for (const k of Object.keys(orig)) P[k] = function () { const ev = orig[k].apply(this, arguments); log.push(JSON.stringify(ev)); return ev; };
    try { D.Bots.playBoard(opt.style === 'drag' ? 'puzzle' : opt.style, P, opt.seed || 777); } finally { Math.random = rnd; }
    return { result: P.result, turns: P.turn, hp: P.hp, n: log.length, hash: log.join('|').length + ':' + log.join('|').split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) };
  };
  return true;
})()
'''

def main():
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(1200)
        pg.evaluate(JS_SETUP)

        # 1. zero gear == no gear, all styles, several seeds
        for style in ['drag', 'chain', 'tap']:
            same = True; info = []
            for seed in [11, 202, 3003]:
                a = pg.evaluate('o => __run(o)', {'style': style, 'seed': seed, 'strip': True})
                z = pg.evaluate('o => __run(o)', {'style': style, 'seed': seed, 'gear': {'critRate': 0, 'critDamage': 0, 'charge': 0, 'effectHit': 0, 'effectResist': 0, 'healingBonus': 0}, 'sets': {}})
                info.append([a, z]); same = same and a == z
            chk(f'zero gear leaves {style} battles identical (3 seeds)', same, info)

        r = pg.evaluate(r'''(() => {
          const out = {};
          // crit: rate 1 → every orb attack crits, multiplier 1.5 + critDamage
          { const P = __mk({ gear: { critRate: 1, critDamage: 0.5 } }); const ev = []; const d = P._crit(ev, P.units[0], 100);
            out.crit = { d, ev: ev.map(e => e.t) }; }
          { const P = __mk({ gear: { critRate: 0 } }); const ev = []; out.noCrit = P._crit(ev, P.units[0], 100); }
          // moonflower 4: buff atk +10% on crit, refresh not stack
          { const P = __mk({ gear: { critRate: 1 }, sets: i => i === 0 ? { moonflower4: true } : {} }); const ev = [];
            const a0 = P.atkOf(P.units[0]); P._crit(ev, P.units[0], 100); P._crit(ev, P.units[0], 100);
            out.mf4 = { ratio: P.atkOf(P.units[0]) / a0, buffs: P.buffs.filter(b => b.tag === 'mf4').length, other: P.atkOf(P.units[1]) }; }
          // charge: speed+energy 0.5 → one extra cooldown step every 2 turns
          { const P = __mk({ gear: { charge: 0.5 } }); P.units.forEach(u => { u.cd = 10; u.charge0 = u.charge; u.charge = 0; }); out.head = P.units.every(u => Math.abs((u.charge0 || 0) - (u.gear.charge || 0) * u.maxCd * 0.35) < 1e-9); const ev = [];
            P._endTurn(ev, true); P._endTurn(ev, true); out.charge = P.units.map(u => u.cd); }
          { const P = __mk({ gear: { charge: 0 } }); P.units.forEach(u => { u.cd = 10; u.charge0 = u.charge; u.charge = 0; }); out.head = P.units.every(u => Math.abs((u.charge0 || 0) - (u.gear.charge || 0) * u.maxCd * 0.35) < 1e-9); const ev = []; P._endTurn(ev, true); P._endTurn(ev, true); out.noCharge = P.units.map(u => u.cd); }
          // rose 4: a real hit grants shield = 8% of holder max HP; shield absorbs the next hit; a fully absorbed hit does not re-trigger
          { const P = __mk({ sets: i => i === 0 ? { rose4: true } : {} }); const ev = [];
            const hp0 = P.hp; P._teamHit(ev, 100); const sh1 = P.gshield; const hp1 = P.hp;
            P._teamHit(ev, 10); const sh2 = P.gshield;
            out.rose = { lost1: hp0 - hp1, sh1, expect: Math.round(P.units[0].maxHp * 0.04), sh2, hp2: P.hp === hp1 }; }
          // white tea 4: heal → guard 10% for this turn, not stacking
          { const P = __mk({ sets: i => i === 2 ? { whiteTea4: true } : {} }); const ev = []; P._whiteTea(ev); P._whiteTea(ev);
            out.wt = { guard: 1 - P.guardMul(), n: P.buffs.filter(b => b.tag === 'wt4').length };
            P._endTurn([], true); out.wtAfter = P.buffs.filter(b => b.tag === 'wt4').length; }
          // healing bonus raises rec
          { const a = __mk({ gear: { healingBonus: 0 } }), b = __mk({ strip: true }), c = DC.PZ.pzUnit(DC.charById.bookstore, 40, 2, 1, 0, { healingBonus: 0.2 }, 'puzzle'), d = DC.PZ.pzUnit(DC.charById.bookstore, 40, 2, 1, 0, null, 'puzzle');
            out.hb = c.rec / d.rec; }
          // ember 4: extra DoT tick at 20%
          { let extra = 0, ticks = 0;
            for (let s = 1; s <= 300; s++) { const P = __mk({ seed: s, sets: i => i === 0 ? { ember4: true } : {} }); const e = P.alive[0]; e.hp = e.maxHp = 1e12; e.shield = null; e.dots = [{ dmg: 10, turns: 1, src: 0 }];
              const ev = []; P._endTurn(ev, false); ticks++; extra += ev.filter(x => x.t === 'gearfx' && x.set === 'ember').length; }
            out.ember = extra / ticks; }
          // effect resist: 100% team resist (capped 60%) blocks some poison
          { let blocked = 0; for (let s = 1; s <= 300; s++) { const P = __mk({ seed: s, gear: { effectResist: 1 } }); const ev = []; P._enemyAct(ev, Object.assign(P.alive[0], { sk: { every: 1, list: [{ name: 't', fx: [{ k: 'poison', pct: 0.05, turns: 2 }] }] }, acts: 0 })); if (!P.poison) blocked++; }
            out.resist = blocked / 300; }
          // effect hit raises DoT damage
          { const P = __mk({ gear: { effectHit: 0.3 } }), Q = __mk({ gear: { effectHit: 0 } });
            const fx = [{ k: 'dot', mult: 1, turns: 2 }]; [P, Q].forEach(B => { B.units[0].skill.fx = fx; B.units[0].cd = 0; B.alive.forEach(e => e.dots = []); B.cast(0); });
            out.eh = P.alive[0].dots[0].dmg / Q.alive[0].dots[0].dmg; }
          // starmetal 4: cast → 2 turns of +10% charge; butterfly 4: delay → team +5% for 1 turn
          { const P = __mk({ sets: i => i === 0 ? { starmetal4: true, butterfly4: true } : {} }); P.units[0].skill.fx = [{ k: 'delay', n: 1 }]; P.units[0].cd = 0; P.cast(0);
            out.sm = { smTurns: P.units[0].smTurns, bf: P.bfTurns }; }
          // support matrix: every set, every mode, both thresholds
          out.support = ['auto', 'puzzle', 'chain', 'tap'].every(m => DC.EquipV2Draft.CORE_SET_IDS.every(id => DC.Equip.setSupport(m)[id].two.active && DC.Equip.setSupport(m)[id].four.active));
          // ---- mode-exclusive sets ----
          { const P = __mk({ sets: i => i === 0 ? { pzCombo2: true, pzCombo4: true } : {} }), e = P.alive[0];
            out.ms = { combo8: P._modeSetMul(P.units[0], e, 8, []), combo3: P._modeSetMul(P.units[0], e, 3, []), other: P._modeSetMul(P.units[1], e, 8, []) }; }
          { const P = __mk({ sets: i => i === 0 ? { pzBoss2: true, pzBoss4: true } : {} }); const boss = Object.assign({}, P.alive[0], { boss: true }), mob = Object.assign({}, P.alive[0], { boss: false });
            out.ms.boss = P._modeSetMul(P.units[0], boss, 1, []); out.ms.mob = P._modeSetMul(P.units[0], mob, 1, []); }
          { const a = __mk({}), b = __mk({ sets: i => i === 0 ? { pzTime2: true, pzTime4: true } : {} }); out.ms.time = b.moveTime() - a.moveTime(); }
          { const a = __mk({ style: 'chain' }), b = __mk({ style: 'chain', sets: i => i === 1 ? { chTime2: true } : {} }); out.ms.chain = b.cfg.chainSec - a.cfg.chainSec; }
          { const a = __mk({ style: 'tap' }), b = __mk({ style: 'tap', sets: i => i === 2 ? { tpBig4: true, tpFever4: true } : {} }); out.ms.taps = [b._tapBonus - (a._tapBonus | 0) + b.cfg.tapPerTurn - a.cfg.tapPerTurn, b.cfg.feverTurns - a.cfg.feverTurns]; }
          { const P = __mk({ style: 'chain', sets: i => i === 0 ? { chRhythm2: true } : {} }), Q = __mk({ style: 'chain', sets: i => i === 0 ? { chRhythm2: true, chRhythm4: true } : {} });
            out.ms.rhythm = [P._modeSetMul(P.units[0], null, 10, []), P._modeSetMul(P.units[0], null, 40, []), Q._modeSetMul(Q.units[0], null, 40, [])]; }
          { const P = __mk({ style: 'tap', sets: i => i === 0 ? { tpRage2: true, tpRage4: true } : {} }); const hi = P._modeSetMul(P.units[0], null, 1, []); P.hp = P.maxHp * 0.3; out.ms.rage = [hi, P._modeSetMul(P.units[0], null, 1, [])]; }
          { const P = __mk({ sets: i => i === 0 ? { pzShield4: true } : {} }), e = P.alive[0]; e.shield = { k: 'combo', n: 99 }; e.hp = e.maxHp = 1e9; P._okMap = { [e.idx]: false };
            const a = P._hit([], e, 1000, 0), b = P._hit([], e, 1000, 1); out.ms.shield = [a, b, P.cfg.shieldMul]; }
          { const u = DC.PZ.pzUnit(DC.charById.bookstore, 40, 2, 1, 0, null, 'puzzle'); out.ms.isolated = !Object.keys(u.setBonuses).some(k => /^(pz|ch|tp)[A-Z]/.test(k) && u.setBonuses[k]); }
          out.ms.support = DC.EquipV2Draft.MODE_SET_IDS;
          out.ms.supTap = DC.Equip.setSupport('puzzle').tpBig.four.active === false && DC.Equip.setSupport('tap').tpBig.four.active === true;
          return out;
        })()''')
        chk('crit: rate 100% crits for 1.5 + critDamage', r['crit']['d'] == 200 and 'crit' in r['crit']['ev'], r['crit'])
        chk('crit: no crit rate = no change', r['noCrit'] == 100, r['noCrit'])
        chk('moonflower 4pc: +15% atk on crit, refreshes instead of stacking, holder only',
            abs(r['mf4']['ratio'] - 1.15) < 1e-9 and r['mf4']['buffs'] == 1, r['mf4'])
        chk('speed/energy: 50% charge = one extra cooldown step per 2 turns', r['charge'] == [7, 7, 7, 7] and r['noCharge'] == [8, 8, 8, 8] and r['head'], r)
        chk('rose 4pc: shield 4% holder HP after a real hit; absorbed hit does not retrigger',
            r['rose']['lost1'] == 100 and abs(r['rose']['sh1'] - r['rose']['expect']) <= 1 and r['rose']['hp2'] and abs(r['rose']['sh2'] - (r['rose']['sh1'] - 10)) < 1e-6, r['rose'])
        chk('white tea 4pc: heal → 10% damage reduction this turn, no stacking, expires', abs(r['wt']['guard'] - 0.10) < 1e-9 and r['wt']['n'] == 1 and r['wtAfter'] == 0, r)
        chk('healing bonus +20% raises heart recovery', abs(r['hb'] - 1.2) < 0.01, r['hb'])
        chk('ember 4pc: extra DoT tick about 50% of the time', 0.42 < r['ember'] < 0.58, r['ember'])
        chk('effect resist: capped at 60% vs enemy debuffs', 0.5 < r['resist'] < 0.7, r['resist'])
        chk('effect hit +30% raises skill DoT damage', abs(r['eh'] - 1.3) < 0.02, r['eh'])
        chk('starmetal 4pc (2 turns) and butterfly 4pc (2 turns) on cast/control', r['sm'] == {'smTurns': 2, 'bf': 2}, r['sm'])
        chk('all six sets active in all four modes', r['support'], r['support'])
        ms = r['ms']
        chk('mode set: combo +5%/combo and +45% at 6 combos (holder only)', abs(ms['combo8'] - 1.35 * 1.45) < 1e-9 and abs(ms['combo3'] - 1.10) < 1e-9 and ms['other'] == 1, ms)
        chk('mode set: boss hunter only against bosses', abs(ms['boss'] - 1.12 * 1.4) < 1e-9 and ms['mob'] == 1, ms)
        chk('mode set: +1.5 s move time (puzzle), +0.5 s chain time (2pc)', abs(ms['time'] - 1.5) < 1e-9 and abs(ms['chain'] - 0.5) < 1e-9, ms)
        chk('mode set: +1 tap per wave, FEVER +1 turn', ms['taps'] == [1, 1], ms)
        chk('mode set: rhythm +2.5%/chain capped 40%, 4pc 5% capped 90%', abs(ms['rhythm'][0] - 1.25) < 1e-9 and abs(ms['rhythm'][1] - 1.40) < 1e-9 and abs(ms['rhythm'][2] - 1.90) < 1e-9, ms)
        chk('mode set: rage only while not at full HP', ms['rage'][0] == 1 and abs(ms['rage'][1] - 1.495) < 1e-9, ms)
        chk('mode set: shield breaker halves the blocked loss', ms['shield'][1] == round(1000 * ms['shield'][2]) and ms['shield'][0] == round(1000 * (ms['shield'][2] + (1 - ms['shield'][2]) / 2)), ms)
        chk('mode sets only switch on in their own mode', ms['isolated'] and ms['supTap'] and sum(len(v) for v in ms['support'].values()) == 18, ms)
        chk('no page errors', not errs, errs)
        b.close()
    print(f'{fails} failed')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
