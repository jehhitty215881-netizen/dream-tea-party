#!/usr/bin/env python3
"""English mode: no Chinese may be left on the main screens or in character / gear / monster data. Fix gaps in i18n-extra.js."""
import os, re, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html')
CJK = re.compile('[\u3400-\u9fff]'); OK = {'中文'}; bad = {}
SEEN = """()=>{const o=[],w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||/STYLE|SCRIPT/.test(p.nodeName)||p.closest('[lang=ja],[translate=no]')||!p.getClientRects().length)continue;const t=n.nodeValue.trim();if(t)o.push(t)}return o}"""
DATA = """()=>{const o=[],T=DC.I18N.translate,V=DC.EquipV2Draft;const a=z=>z&&o.push([z,T(z)]);
for(const c of DC.CHARS){a(c.name);a(c.sub);a(c.tag);a(c.elem);for(const k of ['passive','basic','skill','ult'])if(c[k]){a(c[k].name);a(c[k].desc)}o.push([c.id,DC.PZ.describeSkill(c.id)],[c.id,DC.PZ.describeLeader(c.id)]);const l=DC.PZ.LS[c.id];l&&a(l.name)}
for(const id in V.SETS){a(V.SETS[id].name);a(DC.UI.gearSetText(id,2));a(DC.UI.gearSetText(id,4))}for(const s of V.SLOTS)a(s.name);for(const m of DC.Monsters.ALL)a(m.name);
for(const q of ['R','SR','UR'])for(let i=0;i<400;i++){const r=V.grantGear({...DC.Game.s},{rarity:q,source:'code'},Math.random);if(r&&r.ok)for(const k in r.save.gear.items)a(r.save.gear.items[k].name)}
for(const n of DC.Mail.NEWS)if(!n.draft){o.push([n.id,n.en],...n.enBody.map(b=>[n.id,[].concat(b).join(' ')]))}return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 360, 'height': 645}, locale='en-US').new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(URL); pg.wait_for_timeout(1500)
    pg.evaluate("""()=>{const s=DC.Game.s,V=DC.EquipV2Draft;let g=s.gear;s.stats.battles=9;for(const c of DC.CHARS)s.owned[c.id]=s.owned[c.id]||{...s.owned.alice};for(let i=0;i<30;i++){const r=V.grantGear({...s,gear:g},{rarity:['R','SR','UR'][i%3],source:'code'},Math.random);if(r.ok)g=r.save.gear}s.gear=g;DC.Game.save()}""")
    pg.reload(); pg.wait_for_timeout(2000)
    def look(tag):
        pg.wait_for_timeout(250)
        for t in pg.evaluate(SEEN):
            if CJK.search(t) and t not in OK: bad.setdefault(t, tag)
    for s in ['home', 'team', 'gear', 'dex', 'summon', 'quest']: pg.evaluate("k=>{DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.go(k)}", s); look(s)
    for a in ['settings', 'events', 'bag', 'news', 'fight', 'teams', 'weekly', 'aiinfo', 'redeem', 'mondex', 'dungeon', 'poolinfo', 'elemguide', 'guide']: pg.evaluate("k=>{DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.ACT[k]({},document.createElement('i'))}", a); look(a)
    for c in pg.evaluate("DC.CHARS.map(c=>c.id)"): pg.evaluate("k=>{DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.ACT.detail({id:k})}", c); look('detail ' + c)
    for z, t in pg.evaluate(DATA):
        if t and CJK.search(t): bad.setdefault(z + ' => ' + t, 'data')
    b.close()
for t, w in list(bad.items())[:40]: print('LEFT', w, '|', t[:200])
print('errors', errs[:3]); print(len(bad), 'untranslated'); sys.exit(1 if bad or errs else 0)
