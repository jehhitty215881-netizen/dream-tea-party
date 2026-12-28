#!/usr/bin/env python3
"""Player requests 2026-12-28: auto-target of the next attacker, volume sliders."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
SHUT = "DC.UI.stack.slice().forEach(o=>DC.UI.close(o));"
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW', has_touch=True).new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1500)
    g.evaluate("DC.Game.s.nb=0;DC.First.sync();for(const k of ['puzzle','chain','tap','ult'])DC.Game.tutDone(k);" + SHUT)
    ok(g.evaluate("""()=>{const D=DC;return D.CFG.rar.UR.stat===D.CFG.rar.SR.stat&&D.CHARS.filter(c=>D.rarOf(c)==='UR').every(c=>[0,3,5].every(s=>Math.abs(D.charStats(c,60,s,0,null).atk/D.charStats(c,60,0,0,null).atk-(1+D.CFG.starStat*s))<.02))}"""), 'URs have no raw stat advantage (design rule: URs win through mechanics)')
    start = "([st,cds])=>{" + SHUT + "DC.PuzzleUI.stop();const D=DC,mk=D.Game.makePuzzle;D.Game.makePuzzle=function(){const r=mk.apply(this,arguments),P=r.battle,e=P.enemies[0];P.enemies=cds.map((c,i)=>Object.assign({},e,{idx:i,cd:c,cdMax:9,hp:1e12,maxHp:1e12,shield:null,esh:null,statuses:[],dots:[]}));return r};D.PuzzleUI.start(12,null,st);D.Game.makePuzzle=mk;return D.PuzzleUI._test.P.target}"
    XY = "()=>{const m=DC.First.findMove(DC.PuzzleUI._test.P,'tap'),r=document.querySelector('#pz-board').getBoundingClientRect();return [r.left+(m.at[1]+.5)*r.width/6,r.top+(m.at[0]+.5)*r.height/5]}"
    g.evaluate("for(const c of DC.CHARS)DC.Game.s.owned[c.id]={lv:60,star:0,sk:1,bt:0};DC.Game.s.team=['candy','mushroom','steam','lunap']")
    ok([g.evaluate(start, [s, [5, 2, 3]]) for s in ('drag', 'chain', 'tap')] == [1, 1, 1] and g.locator('#pz-e .tgt').get_attribute('data-e') == '1', 'the enemy with the lowest number is targeted in all three modes')
    def turn(g):
        for _ in range(3): g.wait_for_function("!DC.PuzzleUI._test.busy", timeout=20000); g.touchscreen.tap(*g.evaluate(XY)); g.wait_for_timeout(300)
        g.wait_for_function("!DC.PuzzleUI._test.busy", timeout=20000)
    g.evaluate(start, ['tap', [7, 2, 3]]); g.wait_for_timeout(1500); g.evaluate("DC.PuzzleUI._test.P.enemies[1].cd=9"); turn(g); ok(g.evaluate("DC.PuzzleUI._test.P.target") == 2, 'when the numbers change, the next attacker is targeted')
    g.evaluate(start, ['tap', [4, 1, 2]]); g.wait_for_timeout(1500); g.evaluate("DC.UI.ACT.ptarget({e:0})"); turn(g); ok(g.evaluate("DC.PuzzleUI._test.P.target") == 0, "the player's own pick stays")
    g.evaluate("DC.Game.s.atg=0"); ok(g.evaluate(start, ['tap', [5, 2, 3]]) == 0, 'switched off: the first enemy, as before'); g.evaluate("DC.PuzzleUI.stop();DC.Game.s.atg=1;DC.UI.go('home');" + SHUT)
    g.evaluate("DC.UI.ACT.settings({})"); g.wait_for_timeout(300); g.locator('[data-vol=bgm]').fill('20'); g.locator('[data-vol=sfx]').fill('0')
    ok(g.evaluate("[DC.BGM.st.vol.toFixed(2),DC.BGM.el.volume.toFixed(2),DC.SFX.out.gain.value].join()") == '0.04,0.04,0' and '20%' in g.inner_text('.vol-row'), 'volume sliders set music and sound'); g.wait_for_timeout(100)
    g.reload(); g.wait_for_timeout(1200); ok(g.evaluate("DC.BGM.st.vol.toFixed(2)") == '0.04', 'the volume is remembered'); ok(errs == [], f'no page errors {errs[:2]}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
