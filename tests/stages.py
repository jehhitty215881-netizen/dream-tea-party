#!/usr/bin/env python3
"""Stages 1-600: tables complete, every stage can be built, late stages are beatable, the stage list works, old saves keep their progress."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
JS = """()=>{const D=DC,o={max:D.MAX_STAGE,len:[...Object.values(D.STAGE_TUNE),...Object.values(D.PAR)].map(a=>a.length)};
 o.bad=[];for(let n=1;n<=600;n++){for(const st of [D.makeStage(n),D.PZ.makePuzzleStage(n)]){if(!st.waves.length||st.waves.some(w=>!w.length||w.some(e=>!(e.maxHp>0)||!(e.atk>0)||!Number.isFinite(e.maxHp))))o.bad.push(n)}}
 o.rec=[300,301,401,501,600].map(D.recShow);
 const TS=[['magician','crimson','mowei','candy'],['nihuai','sugarduo','steam','tatiduo'],['bluebox','selina','steam','umi']],win=(m,n)=>Math.max(...TS.map(T=>win1(T,m,n))),win1=(T,m,n)=>{let w=0;for(let k=0;k<6;k++){if(m==='auto'){const b=new D.Battle({allies:T.map(i=>D.unitSpec(D.charById[i],90,5,10,3,{hp:.24,atk:.27,def:.15})),waves:D.makeStage(n).waves,seed:k*7+1,auto:true});b.runToEnd();w+=b.result==='win'}else{const P=new D.PZ.Puzzle({allies:T.map(i=>D.PZ.pzUnit(D.charById[i],90,5,10,3,{hp:.24,atk:.27,def:.15},m)),waves:D.PZ.makePuzzleStage(n).waves,seed:k*7+1,leader:T[0],style:m==='puzzle'?'drag':m});D.Bots.playBoard(m,P,k);w+=P.result==='win'}}return w};
 o.win=['auto','puzzle','chain','tap'].map(m=>[350,450,599,600].map(n=>win(m,n)));
 const hp=(m,n)=>{const w=D.makeStage(n).waves[0][0];return w.maxHp};o.grow=hp('auto',599)>hp('auto',301);
 return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.set_default_timeout(60000); g.goto(URL); g.wait_for_timeout(1500); r = g.evaluate(JS)
    ok(r['max'] == 600 and set(r['len']) == {600} and len(r['len']) == 8, f'600 stages, difficulty and star tables complete {r["len"]}'); ok(r['bad'] == [], f'every stage builds {r["bad"][:5]}'); ok(r['rec'] == [60, 70, 80, 90, 90], f'recommended level {r["rec"]}')
    ok(all(x[0] >= 5 and x[3] >= 1 for x in r['win']) and r['grow'], f'finished teams without UR can clear stage 600 in all four modes {r["win"]}')
    g.evaluate("()=>{const s=DC.Game.s,q=s.prog[s.mode];q.cleared=300;q.sel=300;DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.Game.save();DC.UI.go('home')}"); g.wait_for_timeout(300)
    ok(g.evaluate("DC.Game.maxStage()") == 301, 'a save that had finished stage 300 can go on to 301'); g.click('.home-stage-heading'); g.wait_for_timeout(300)
    ok(g.locator('.stg-grid button').count() == 50 and g.locator('.stg-tabs button').count() == 12, 'stage list: 12 pages of 50'); g.click('[data-act=stgpage][data-p="6"]'); ok(g.locator('.stg-grid button:not([disabled])').count() == 1, 'only stage 301 is open on the next page'); g.click('[data-act=stgpick][data-n="301"]'); g.wait_for_timeout(200)
    ok(g.evaluate("DC.Game.prog().sel") == 301 and '301' in g.inner_text('.home-stage-heading'), 'jump to a stage from the list')
    g.evaluate("DC.UI.ACT.fight()"); g.wait_for_timeout(300); g.click('.fp-stage-info'); g.wait_for_timeout(200); g.click('[data-act=stgpage][data-p="1"]'); g.click('[data-act=stgpick][data-n="77"]'); g.wait_for_timeout(200); ok('77' in g.inner_text('.fp-stage-info'), 'the battle window uses the same list'); ok(not errs, f'no page errors {errs}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
