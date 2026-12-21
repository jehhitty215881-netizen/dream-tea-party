"""Parity check: the pure TS gacha module (src/systems/gacha) must pull exactly what the live game pulls.
Both sides use mulberry32 with the same seed; the live side gets it by replacing Math.random.
Needs: the local server on 127.0.0.1:8765 (as in CI) and Node 22+."""
import json, subprocess, sys, tempfile, os
from playwright.sync_api import sync_playwright

URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html')
JS = r'''
(args) => {
  const G = DC.Game, D = DC;
  const mul = D.mulberry32;
  const res = { cfg: { rates: Object.fromEntries(Object.entries(D.CFG.rar).map(([k, v]) => [k, v.rate])), urPity: D.CFG.urPity,
                       upRate: (G.bnUp(undefined, 'std') || { rate: D.CFG.up.rate }).rate, spark: !!D.CFG.up.spark, maxStar: D.CFG.maxStar },
                banners: [] };
  const allChars = D.CHARS.map(c => ({ id: c.id, rarity: D.rarOf(c), limited: !!c.limited }));
  for (const bn of args.banners) {
    const up = G.bnUp(undefined, bn);
    const ctx = { allChars, pool: ['UR', 'SR', 'R'].flatMap(r => G.pool(r, undefined, bn).map(c => ({ id: c.id, rarity: r, limited: !!c.limited }))),
                  urOrder: G.upOrder(), upId: up ? up.id : null, upIds: up ? (up.ids || [up.id]) : [], limited: !!(up && up.limited) };
    // keep pools in D.CHARS order, as G.pool does
    const order = new Map(D.CHARS.map((c, i) => [c.id, i])); ctx.pool.sort((a, b) => order.get(a.id) - order.get(b.id));
    const K = G.bnOf(bn) === 'lim' ? ['pityL', 'upGL'] : ['pity', 'upG'];
    G.s[K[0]] = 0; G.s[K[1]] = 0;
    const owned = JSON.parse(JSON.stringify(G.s.owned));
    const rnd = Math.random; Math.random = mul(args.seed);
    const singles = []; for (let i = 0; i < args.singles; i++) singles.push(G.nextPull(bn));
    // ten-pull without spending/applying: same steps as G.summon before applyPull
    const tens = [];
    for (let t = 0; t < args.tens; t++) {
      const n = 10, rolls = []; for (let i = 0; i < n; i++) rolls.push(G.nextPull(bn));
      const isUR = id => D.rarOf(D.charById[id]) === 'UR';
      const sr = G.pool('SR', undefined, bn).map(c => c.id); let srSlot = -1;
      if (sr.length && !rolls.some(id => sr.includes(id) || isUR(id))) { srSlot = n - 2; rolls[srSlot] = sr[Math.floor(Math.random() * sr.length)]; }
      const un = D.CHARS.filter(c => !owned[c.id] && D.rarOf(c) !== 'UR').map(c => c.id), allUn = D.CHARS.filter(c => !owned[c.id]).map(c => c.id);
      if (un.length && !rolls.some(id => allUn.includes(id))) { let k = n - 1; while (k >= 0 && (isUR(rolls[k]) || k === srSlot)) k--; if (k >= 0) rolls[k] = un[Math.floor(Math.random() * un.length)]; }
      tens.push(rolls);
    }
    Math.random = rnd;
    res.banners.push({ name: bn, seed: args.seed, singles: args.singles, tens: args.tens, owned, ctx,
                       live: { singles, tens, state: { pity: G.s[K[0]] | 0, spark: G.s[K[1]] | 0 } } });
  }
  return res;
}'''

def main():
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(timezone_id='Asia/Taipei')
        when = os.environ.get('DTP_NOW')   # e.g. 2026-12-23T12:00:00+08:00 → check a day with two limited UPs
        if when: ctx.add_init_script("(()=>{const T=new Date('%s').getTime(),off=T-Date.now();const N=Date.now;const O=Date;window.Date=class extends O{constructor(...a){super(...(a.length?a:[N()+off]))}static now(){return N()+off}};})()" % when)
        pg = ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(1200)
        src = pg.evaluate('DC.Game.summon.toString()')
        data = pg.evaluate(JS, {'banners': ['std', 'lim'], 'seed': 20261220, 'singles': 3000, 'tens': 40})
        b.close()
    # guard: the replay above copies G.summon's ten-pull steps; fail loudly if the live code changes
    for needle in ['srSlot = n - 2', "D.rarOf(c) !== 'UR'", 'isUR(rolls[k]) || k === srSlot']:
        assert needle in src, 'live G.summon changed, update gacha.ts and this test: missing ' + needle
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(data, f)
    out = subprocess.run(['node', '--experimental-strip-types', '--no-warnings', 'tests/gacha_parity_run.ts', f.name],
                         capture_output=True, text=True, check=True).stdout
    ts = json.loads(out); bad = 0
    for bn in data['banners']:
        live, mine = bn['live'], ts[bn['name']]
        ok = live == mine
        ur = sum(1 for i in live['singles'] if next(c for c in bn['ctx']['allChars'] if c['id'] == i)['rarity'] == 'UR')
        print(('PASS' if ok else 'FAIL'), bn['name'], 'banner:', len(live['singles']), 'singles +', len(live['tens']), 'ten-pulls identical' if ok else 'differ',
              '| UR', ur, 'UP', bn['ctx']['upId'])
        if not ok:
            bad += 1
            for i, (a, c) in enumerate(zip(live['singles'], mine['singles'])):
                if a != c: print('  first single diff at', i, a, c); break
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
