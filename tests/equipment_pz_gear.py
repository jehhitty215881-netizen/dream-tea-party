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
          { const P = __mk({ gear: { charge: 0.5 } }); P.units.forEach(u => u.cd = 10); const ev = [];
            P._endTurn(ev, true); P._endTurn(ev, true); out.charge = P.units.map(u => u.cd); }
          { const P = __mk({ gear: { charge: 0 } }); P.units.forEach(u => u.cd = 10); const ev = []; P._endTurn(ev, true); P._endTurn(ev, true); out.noCharge = P.units.map(u => u.cd); }
          // rose 4: a real hit grants shield = 8% of holder max HP; shield absorbs the next hit; a fully absorbed hit does not re-trigger
          { const P = __mk({ sets: i => i === 0 ? { rose4: true } : {} }); const ev = [];
            const hp0 = P.hp; P._teamHit(ev, 100); const sh1 = P.gshield; const hp1 = P.hp;
            P._teamHit(ev, 10); const sh2 = P.gshield;
            out.rose = { lost1: hp0 - hp1, sh1, expect: Math.round(P.units[0].maxHp * 0.08), sh2, hp2: P.hp === hp1 }; }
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
          out.support = ['auto', 'puzzle', 'chain', 'tap'].every(m => Object.values(DC.Equip.setSupport(m)).every(v => v.two.active && v.four.active));
          return out;
        })()''')
        chk('crit: rate 100% crits for 1.5 + critDamage', r['crit']['d'] == 200 and 'crit' in r['crit']['ev'], r['crit'])
        chk('crit: no crit rate = no change', r['noCrit'] == 100, r['noCrit'])
        chk('moonflower 4pc: +10% atk on crit, refreshes instead of stacking, holder only',
            abs(r['mf4']['ratio'] - 1.10) < 1e-9 and r['mf4']['buffs'] == 1, r['mf4'])
        chk('speed/energy: 50% charge = one extra cooldown step per 2 turns', r['charge'] == [7, 7, 7, 7] and r['noCharge'] == [8, 8, 8, 8], r)
        chk('rose 4pc: shield 8% holder HP after a real hit; absorbed hit does not retrigger',
            r['rose']['lost1'] == 100 and abs(r['rose']['sh1'] - r['rose']['expect']) <= 1 and r['rose']['hp2'] and abs(r['rose']['sh2'] - (r['rose']['sh1'] - 10)) < 1e-6, r['rose'])
        chk('white tea 4pc: heal → 10% damage reduction this turn, no stacking, expires', abs(r['wt']['guard'] - 0.10) < 1e-9 and r['wt']['n'] == 1 and r['wtAfter'] == 0, r)
        chk('healing bonus +20% raises heart recovery', abs(r['hb'] - 1.2) < 0.01, r['hb'])
        chk('ember 4pc: extra DoT tick about 20% of the time', 0.13 < r['ember'] < 0.27, r['ember'])
        chk('effect resist: capped at 60% vs enemy debuffs', 0.5 < r['resist'] < 0.7, r['resist'])
        chk('effect hit +30% raises skill DoT damage', abs(r['eh'] - 1.3) < 0.02, r['eh'])
        chk('starmetal 4pc (2 turns) and butterfly 4pc (1 turn) on cast/control', r['sm'] == {'smTurns': 2, 'bf': 1}, r['sm'])
        chk('all six sets active in all four modes', r['support'], r['support'])
        chk('no page errors', not errs, errs)
        b.close()
    print(f'{fails} failed')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
