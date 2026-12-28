#!/usr/bin/env python3
"""New players: guided first battle, modes and playstyles open step by step, idle hints, what-to-do box after a defeat. Old saves stay as they were."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
XY = """st=>{const m=DC.First.findMove(DC.PuzzleUI._test.P,st),r=document.querySelector('#pz-board').getBoundingClientRect();return (st==='tap'?[m.at]:m.cells).map(([y,x])=>[r.left+(x+.5)*r.width/6,r.top+(y+.5)*r.height/5])}"""
SHUT = "DC.UI.stack.slice().forEach(o=>DC.UI.close(o))"
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def page():
        g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW', has_touch=True).new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(2300); return g
    idle = lambda g: (g.wait_for_timeout(500), g.wait_for_function("!DC.PuzzleUI._test.busy", timeout=20000), g.wait_for_timeout(500))
    def play(g, st):
        q = g.evaluate(XY, st); g.mouse.move(*q[0]); g.mouse.down(); [g.mouse.move(*x, steps=6) for x in q[1:]]; g.mouse.up(); idle(g)
    g = page()
    ok('歡迎' in g.inner_text('.dialog'), 'a new save is welcomed'); g.click('.dialog .btn.primary'); g.wait_for_timeout(1700)
    ok(g.evaluate("[DC.UI.cur,document.querySelector('#s-puzzle').dataset.style].join()") == 'puzzle,tap' and '1/3' in g.inner_text('.nb-tip') and g.locator('.nb-hand').count() == 1, 'it goes straight into a tap battle with a finger on the board')
    g.wait_for_timeout(1500); ok('1/3' in g.inner_text('.nb-tip'), 'the first step waits for the player'); play(g, 'tap'); ok('2/3' in g.inner_text('.nb-tip'), 'clearing a group moves on'); play(g, 'tap'); ok('3/3' in g.inner_text('.nb-tip') and g.locator('.pc.ready.nb-card').count() == 1, 'step 3 lights up an ultimate')
    g.locator('.pc.nb-card').click(); g.wait_for_timeout(2500); idle(g); ok(g.evaluate("DC.Game.tutSeen('tap')&&DC.Game.tutSeen('ult')"), 'casting it finishes the lesson')
    ok(g.evaluate("DC.Style.active(DC.Game.s.team).dusk||0") == 0 and g.locator('.ph-badge').count() == 0, 'no playstyle badge in the first battles')
    g.evaluate("DC.PuzzleUI.stop();" + SHUT + ";DC.Game.s.prog.tap.cleared=1;DC.UI.go('home')"); g.wait_for_timeout(300); g.evaluate(SHUT + ";DC.UI.ACT.fight()"); g.wait_for_timeout(300)
    ok(g.locator('.fp-mode.lock').count() == 3, 'three modes are locked at first'); g.click('.fp-mode.lock'); ok(g.locator('.fp-mode.on[data-m=tap]').count() == 1, 'a locked mode cannot be picked')
    r = g.evaluate("""()=>{const G=DC.Game,s=G.s,f=(m,n)=>{s.prog[m].cleared=n-1;return G.finish('win',DC.PZ.makePuzzleStage(n),m,{hp:1,moves:1,maxCombo:1,time:1}).unlock||''};const a=[f('tap',2),f('tap',3),DC.First.locked('auto'),DC.STYLE_HIDE];a.push(f('tap',10),s.nb,DC.STYLE_HIDE);return a}""")
    ok(r == ['', 'modes', False, True, 'style', 0, False], f'stage 3 opens the modes, stage 10 opens playstyles {r}')
    for st, k in (('drag', 'puzzle'), ('chain', 'chain')):
        g.evaluate(SHUT + f";DC.PuzzleUI.start(1,null,'{st}')"); g.wait_for_timeout(1600); a = g.inner_text('.nb-tip'); play(g, st); ok('1/' in a and (g.evaluate(f"DC.Game.tutSeen('{k}')") or '2/' in g.inner_text('.nb-tip')), f'{k}: the move shown by the finger really clears'); g.evaluate("DC.PuzzleUI.stop()")
    g.evaluate("for(const k of ['puzzle','chain','tap','tip_tap_0','tip_tap_1','tip_tap_2'])DC.Game.tutDone(k);DC.PuzzleUI.start(20,null,'tap')"); g.wait_for_timeout(2500); g.evaluate(SHUT); n0 = g.locator('.nb-on').count(); g.wait_for_timeout(6500); ok(n0 == 0 and g.locator('.nb-on').count() >= 3, 'five idle seconds: clearable orbs glow'); g.evaluate("DC.PuzzleUI.stop()")
    lose = "([m,t,gold])=>{const s=DC.Game.s;for(const i of ['crimson','tynan','magician','corwin','candy'])s.owned[i]={lv:4,star:0,sk:1,bt:0};s.team=t;s.gold=gold;const st=m==='auto'?DC.makeStage(20):DC.PZ.makePuzzleStage(20);const d=document.createElement('div');d.className='result';d.innerHTML=DC.First.resultHTML(m,st,false,{},{enemies:[{hp:5,maxHp:100,alive:true}],waves:[1],waveIdx:0});document.querySelector('#layer').appendChild(d);return d.innerText}"
    for m in ('auto', 'drag', 'chain', 'tap'):
        t = g.evaluate(lose, [m, ['crimson', 'tynan', 'magician', 'corwin'], 5000]); ok('等級差' in t and '補血' in t and '一鍵升級' in t, f'{m}: a defeat says what is missing'); g.evaluate("document.querySelectorAll('.result').forEach(e=>e.remove())")
    g.evaluate(lose, ['tap', ['crimson', 'tynan', 'magician', 'corwin'], 5000]); g.evaluate("document.querySelector('.result [data-k=lv]').click()"); g.evaluate("document.querySelector('.result [data-k=heal]').click()")
    ok(g.evaluate("[DC.Game.s.gold<5000,DC.Game.s.team.length,DC.Game.s.team[0],Math.min(...DC.Game.s.team.slice(0,1).map(i=>DC.Game.owned(i).lv))>4].join()") == 'true,4,crimson,true', 'the two buttons level the team and bring in a healer, the leader stays')
    t = g.evaluate(lose, ['tap', ['candy', 'crimson'], 0]); ok('隊伍沒有滿' in t and '重打' in t, 'an empty slot and an empty purse are explained')
    o = page(); o.evaluate("(()=>{const s=DC.Game.s;delete s.nb;s.tut={};s.stats.battles=9;DC.Game.save()})()"); o.reload(); o.wait_for_timeout(1500)
    ok(o.evaluate("[DC.First.nb(),DC.First.locked('auto'),!!DC.STYLE_HIDE,DC.First.idleOn()].join()") == 'false,false,false,false', 'old saves: nothing locked, nothing hidden, hints off'); o.evaluate(SHUT + ";DC.UI.ACT.fight()"); o.wait_for_timeout(300); ok(o.locator('.fight-picker .fp-mode').count() == 6 and o.locator('.lock').count() == 0, 'old saves: the battle window is unchanged')
    ok(errs == [], f'no page errors {errs[:2]}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
