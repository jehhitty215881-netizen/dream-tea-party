"""2026-12-24 battle / stage / dungeon rules: per-mode cooldowns, combo shield in Chain, field & DoT stacking, stage table, tea-party blessing, dungeon pity + sweep."""
import sys
from playwright.sync_api import sync_playwright
URL = 'http://127.0.0.1:8765/index.html'
fails = 0
def chk(name, ok, info=''):
    global fails
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f' {info}'))
    if not ok: fails += 1
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(URL); g.wait_for_timeout(1500)
    r = g.evaluate("""() => { const D = DC, o = {}, T = ['moon', 'alice', 'umi', 'tang'];
      const mk = (style, waves) => new D.PZ.Puzzle({ allies: T.map(id => D.PZ.pzUnit(D.charById[id], 40, 0, 1, 0, null, style === 'drag' ? 'puzzle' : style)), waves: waves || D.PZ.makePuzzleStage(20).waves, seed: 3, style });
      o.cd = ['drag', 'chain', 'tap'].map(s => mk(s).units.map(u => u.maxCd));
      { const w = D.PZ.makePuzzleStage(3).waves.map(x => x.slice(0, 1).map(e => Object.assign({}, e, { shield: { k: 'combo', n: 4 }, maxHp: 1e9 })));
        const P = mk('chain', w), hit = l => { const ev = P._settle([], { rounds: l.map(n => ({ groups: [{ t: 3, n, cells: [] }], cleared: [] })), combos: l.length, quiet: true }, false); return ev.filter(e => e.t === 'shield').map(e => e.ok)[0]; };
        o.combo = [hit([3, 3, 3]), hit([6, 5])]; }
      { const f = D.charById.stardeer, B = new D.Battle({ allies: ['stardeer', 'moon', 'alice', 'umi'].map(id => D.unitSpec(D.charById[id], 40, 0, 1, 0, null)), waves: D.makeStage(20).waves, seed: 1, auto: true });
        const u = B.allies[0]; B.run(u, f.ult.fx, null, {}); const a = B.fields.find(x => x.id === 'stardeer').name; B.run(u, f.skill.fx, null, {}); o.field = [a, B.fields.find(x => x.id === 'stardeer').name, B.fields.filter(x => x.id === 'stardeer').length];
        const e = B.enemies[0]; e.statuses = []; B.applyStatus(B.allies[0], e, { t: 'dot', mult: .3, dur: 6 }); B.applyStatus(B.allies[1], e, { t: 'dot', mult: .3, dur: 6 }); B.applyStatus(B.allies[1], e, { t: 'dot', mult: .3, dur: 6 }); o.dots = e.statuses.filter(s => s.t === 'dot').length; }
      o.tune = Object.values(D.STAGE_TUNE).map(a => [a.length, Math.min(...a)]);
      { const c = {}; for (let n = 1; n <= 300; n++) { const e = D.blessOf(n); if (n % 5 === 0 || n < 6) { if (e) o.badBless = n; } else c[e] = (c[e] || 0) + 1; } o.bless = c; }
      { const s = D.Game.s, V = D.EquipV2Draft; s.dg = { moonflower: 3 }; s.dgp = 28; s.prog.auto.cleared = 100; const R = () => 0.5; const q = [D.Dungeon.roll(1, R), D.Dungeon.roll(1, R), s.dgp]; o.pity = q;
        s.sweep = { n: 5, t: Date.now() }; s.gold = 0; const n0 = Object.keys(s.gear.items).length, z = D.Dungeon.sweep('moonflower', 2, 3), bad = D.Dungeon.sweep('moonflower', 4, 1), over = D.Dungeon.sweep('moonflower', 1, 99);
        o.sweep = [z.ok, z.times, z.gold, Object.keys(s.gear.items).length - n0, bad.ok, over.times, D.Game.sweepInfo().n, D.Dungeon.sweep('moonflower', 1, 1).err]; }
      return o; }""")
    chk('cooldowns: chain and tap shorter than drag', all(a >= c > 0 and a > t for a, c, t in zip(*r['cd'])), r['cd'])
    chk('chain combo shield counts the combos shown on screen', r['combo'] == [False, True], r['combo'])
    chk('a weaker field never replaces the stronger one of the same name', r['field'][0] == r['field'][1] and r['field'][2] == 1, r['field'])
    chk('damage over time stacks per character, refreshes for the same one', r['dots'] == 2, r['dots'])
    chk('stage table covers 600 stages in four modes', len(r['tune']) == 4 and all(n == 600 and m >= 20 for n, m in r['tune']), r['tune'])
    chk('tea party: even across six elements, never on boss stages', 'badBless' not in r and len(r['bless']) == 6 and max(r['bless'].values()) - min(r['bless'].values()) <= 2, r)
    chk('dungeon pity: the 30th run without a UR is a UR', r['pity'] == ['R', 'UR', 0], r['pity'])
    chk('dungeon sweep: cleared tiers only, spends sweeps, pays gear and gold', r['sweep'] == [True, 3, 1260, 5, False, 2, 0, 'no-sweeps'], r['sweep'])
    chk('no page errors', not errs, errs); b.close()
print(f'{fails} failed'); sys.exit(1 if fails else 0)
