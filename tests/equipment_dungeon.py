"""Set dungeons, six-slot drops (head included) and main-stage first-clear drops.
Needs the local server on 127.0.0.1:8765 (CI starts it)."""
import json, os, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html')
fails = 0
def chk(name, ok, detail=None):
    global fails
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ' ' + json.dumps(detail, ensure_ascii=False)[:600]))
    if not ok: fails += 1

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='zh-TW'); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1300)
    r = pg.evaluate(r'''(() => {
      const G = DC.Game, DG = DC.Dungeon, V = DC.EquipV2Draft, out = {};
      G.s.prog.puzzle.cleared = 60;
      out.can = [1, 2, 4, 6].map(t => DG.can('rose', t));
      const R = DC.mulberry32(9);
      const a = DG.settle({ ev: { id: 'dg', i: 1, n: 10, dg: 'rose' } }, true, 'puzzle', R);
      out.first = { first: a.first, gems: a.gems, rar: G.s.gear.items[a.items[0]].rarity, cleared: DG.cleared('rose'), can2: DG.can('rose', 2) };
      const rep = DG.settle({ ev: { id: 'dg', i: 1, n: 10, dg: 'rose' } }, true, 'puzzle', R);
      out.rep = { first: rep.first, gold: rep.gold, n: rep.items.length };
      out.lose = DG.settle({ ev: { id: 'dg', i: 1, n: 10, dg: 'rose' } }, false, 'puzzle', R).items.length;
      const slots = {}, rar = { R: 0, SR: 0, UR: 0 }; let onlyRose = true;
      for (let i = 0; i < 1200; i++) { const c = DG.settle({ ev: { id: 'dg', i: 10, n: 10, dg: 'rose' } }, true, 'puzzle', R); const it = G.s.gear.items[c.items[0]];
        if (it.setId !== 'rose') onlyRose = false; slots[it.slot] = (slots[it.slot] | 0) + 1; rar[it.rarity]++; }
      out.onlyRose = onlyRose; out.slots = slots; out.rar = rar;
      out.audit = V.validateOwnership(G.s).ok;
      const st = DC.PZ.makePuzzleStage(61); st.n = 61;
      const r1 = G.finish('win', st, 'puzzle', { hp: 1, moves: 1 }), r2 = G.finish('win', st, 'puzzle', { hp: 1, moves: 1 }), r3 = G.finish('win', st, 'chain', { hp: 1, moves: 1 });
      out.main = { first: (r1.gearDrops || []).length, set1: G.s.gear.items[r1.gearDrops[0]].setId, repeat: (r2.gearDrops || []).length, otherMode: (r3.gearDrops || []).length };
      out.mainSets = [1, 2, 3, 4, 5, 6, 7].map(n => DG.mainSetOf(n));
      out.boss = [10, 20, 50].map(n => { const d = DG.mainDrop(n, R); return G.s.gear.items[d.items[0]].rarity; });
      const ev = G.finish('win', { ev: { id: 'dg', i: 2, n: 10, dg: 'ember' }, n: 15 }, 'puzzle', {});
      out.route = { dg: ev.ev.dg, items: ev.ev.items.length, mainUntouched: G.s.prog.puzzle.cleared };
      out.head = V.grantGear(G.s, { rarity: 'UR', slot: 'head', setId: 'butterfly' }, R).item;
      out.bad = [V.grantGear(G.s, { rarity: 'SSR' }).err, V.grantGear(G.s, { rarity: 'R', slot: 'hat' }).err, V.grantGear(G.s, { rarity: 'R', setId: 'nope' }).err];
      out.ui = DC.UI.dungeonHTML('rose').includes('data-act="dggo"') && DC.UI.eventsHTML().includes('data-act="dungeon"');
      return out;
    })()''')
    chk('tier gating: 1 open, 2 after tier 1, 4 waits for order at progress 60, 6 locked', r['can'] == ['ok', 'order', 'order', 'locked'], r['can'])
    chk('first clear: 💎30, SR or better, unlocks next tier', r['first']['first'] and r['first']['gems'] == 30 and r['first']['rar'] in ('SR', 'UR') and r['first']['cleared'] == 1 and r['first']['can2'] == 'ok', r['first'])
    chk('replay: gold, still exactly one piece', not r['rep']['first'] and r['rep']['gold'] == 360 and r['rep']['n'] == 1, r['rep'])
    chk('loss gives nothing', r['lose'] == 0, r['lose'])
    chk('dungeon drops only its own set', r['onlyRose'], r['slots'])
    chk('all six slots drop, head included, roughly evenly', len(r['slots']) == 6 and min(r['slots'].values()) > 140, r['slots'])
    ur = r['rar']['UR'] / 1200; sr = r['rar']['SR'] / 1200
    chk('tier 10 rarity ≈ UR 11.8% / SR 46.5%', 0.08 < ur < 0.16 and 0.41 < sr < 0.52, r['rar'])
    chk('ownership audit stays valid after 1200+ grants', r['audit'], r['audit'])
    chk('main stage: one drop on first clear per mode, none on replay', r['main']['first'] == 1 and r['main']['repeat'] == 0 and r['main']['otherMode'] == 1, r['main'])
    chk('main stage set is fixed by stage number (6-stage cycle; puzzle/chain/tap: half the time that mode\'s own set)', r['mainSets'] == ['moonflower', 'ember', 'starmetal', 'rose', 'butterfly', 'whiteTea', 'moonflower'] and r['main']['set1'] in ('moonflower', 'pzCombo'), r)
    chk('boss stages: 10/20 at least SR, 50 UR', all(x in ('SR', 'UR') for x in r['boss'][:2]) and r['boss'][2] == 'UR', r['boss'])
    chk('Game.finish routes dungeon stages and leaves main progress alone', r['route']['dg'] == 'ember' and r['route']['items'] == 1 and r['route']['mainUntouched'] == 61, r['route'])
    h = r['head']
    chk('head gear: named by set, main stat, substats', h['slot'] == 'head' and h['name'].startswith('幻蝶・') and h['mainStat'] == {'atk': 4, 'def': 4} and len(h['subStats']) == 4, h)
    chk('grantGear rejects bad rarity / slot / set', r['bad'] == ['invalid-gear-rarity', 'invalid-item-slot', 'invalid-set-id'], r['bad'])
    chk('dungeon sheet and events entry render', r['ui'], r['ui'])
    chk('no page errors', not errs, errs)
    b.close()
print(f'{fails} failed'); sys.exit(1 if fails else 0)
