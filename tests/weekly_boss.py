#!/usr/bin/env python3
"""Weekly boss (rotation, weakness, turn limit, scoring, rewards, weekly reset, score card) and the starter tasks."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
JS = """()=>{const D=DC,W=D.WB,s=D.Game.s,o={};
 o.styles=new Set(W.BOSS.flatMap(b=>b.weak)).size;o.known=W.BOSS.every(b=>b.weak.every(k=>D.Style.INFO[k])&&D.ENEMIES[b.kit]);o.week=[W.weekOf('2026-12-27'),W.weekOf('2026-12-28'),W.weekOf('2027-01-03'),W.weekOf('2027-01-04')].map((x,i,a)=>x-a[0]);
 const run=(m,no,T,sd)=>{const w=W.make(no,m==='auto'?'auto':'puzzle').waves;let b;if(m==='auto'){b=new D.Battle({allies:T.map(i=>D.unitSpec(D.charById[i],60,0,1,0,null)),waves:w,seed:sd,auto:true});W.setup(b,no,m);b.runToEnd()}else{b=new D.PZ.Puzzle({allies:T.map(i=>D.PZ.pzUnit(D.charById[i],60,0,1,0,null,m)),waves:w,seed:sd,leader:T[0],style:m==='puzzle'?'drag':m});W.setup(b,no,m);D.Bots.playBoard(m,b,sd)}return b};
 const T=['magician','crimson','mowei','candy'];o.end=['auto','puzzle','chain','tap'].flatMap(m=>[0,1,2,3,4].map(no=>{const b=run(m,no,T,3);return [m,no,b.result,W.turn(b)<=W.LIMIT[m],W.dmg(b)>0]}));
 const av=(no)=>{let t=0;for(let k=1;k<13;k++)t+=W.points(W.dmg(run('auto',no,T,k)),'auto');return t/12};const A=av(0);const sv=W.BOSS[0].weak;W.BOSS[0].weak=['dusk'];o.weak=A/av(0);W.BOSS[0].weak=sv;o.on=W.styleOn(T,0);
 o.gate=(()=>{const p=s.prog;for(const m in p)p[m].cleared=9;const a=W.open();p.tap.cleared=10;return [a,W.open()]})();
 const g0=s.gems,w0=W.weekOf();const fake=(pts,m)=>{W.cur={enemies:[{hp:1e12-pts/1000*W.REF[m]}],_wb:{weak:false}};return W.settle({ev:{wb:1,no:W.bossNo()}},false,m)};
 const r1=fake(900,'tap'),r2=fake(500,'auto'),r3=fake(9000,'chain'),r4=fake(9000,'chain');o.set=[r1.up.join(''),r1.gems,r2.up.length,r3.up.join(''),r4.up.length,s.gems-g0,s.wb.n,W.best()];
 s.wb.w=w0-1;const n=W.rec();o.reset=[n.w===w0,n.c,n.n,n.b.chain,n.hi];s.wb.w=w0+5;s.wb.c=4;o.back=[W.rec().c,W.rec().w-w0];s.wb='bad';o.bad=W.rec().c;return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.set_default_timeout(60000); g.goto(URL); g.wait_for_timeout(1500); g.evaluate("DC.Game.s.nb=0;DC.Game.s.mode='puzzle';DC.First.sync()"); r = g.evaluate(JS)
    ok(r['styles'] == 10 and r['known'], 'five bosses cover all ten playstyles'); ok(r['week'] == [0, 1, 1, 2], f'a new boss every Monday {r["week"]}'); ok(all(x[2] in ('win', 'lose') and x[3] and x[4] for x in r['end']) and len(r['end']) == 20, 'every boss ends within the turn limit in every mode')
    ok(r['on'] and 1.35 < r['weak'] < 1.75, f'hitting the weakness adds about half {r["on"]} {r["weak"]}'); ok(r['gate'] == [False, True], 'opens after stage 10'); ok(r['set'] == ['DCB', 70, 0, 'ASSS', 0, 220, 4, 9000], f'rewards once a week, best score only {r["set"]}'); ok(r['reset'] == [True, 0, 0, 0, 9000], f'weekly reset keeps the record {r["reset"]}'); ok(r['back'] == [4, 5] and r['bad'] == 0, 'turning the clock back or bad data gives nothing')
    shut = lambda: g.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o))")
    g.evaluate("()=>{const s=DC.Game.s;s.wb=null;s.stats.battles=50;s.auto=true;s.mode='auto';for(const c of DC.CHARS)s.owned[c.id]=s.owned[c.id]||{lv:30,star:0,sk:1,bt:0};s.team=['magician','crimson','mowei','candy'];for(const k of ['home','battle','new55'])s.tut[k]=1}"); shut(); g.evaluate("DC.UI.go('home');DC.UI.ACT.events()"); g.click('.wb-card >> nth=0'); g.wait_for_timeout(300); g.click('[data-act=wbgo]'); g.wait_for_timeout(1200); g.click('#b-skip'); g.wait_for_selector('.wb-res'); ok(g.evaluate("DC.Game.s.wb.n===1&&DC.Game.s.wb.b.auto>0"), 'play a full weekly fight')
    g.click('[data-act=wbshare]'); g.wait_for_selector('.wb-share img'); ok(g.evaluate("document.querySelector('.wb-share img').naturalWidth") in (0, 1080), 'score card'); shut()
    g.evaluate("()=>{const s=DC.Game.s;DC.BattleUI.stop&&DC.BattleUI.stop();s.gd=null;s.teams=[];s.stats.pulls=0;s.elemSeen={};s.rh=null;s.wb=null;for(const m in s.prog)s.prog[m].cleared=0;s.team=DC.STARTERS.slice();for(const i in s.owned)s.owned[i].lv=1;DC.UI.go('home')}"); g.wait_for_timeout(400)
    ok(g.evaluate("DC.Start.todo()") == 0 and '召喚一次角色' in g.inner_text('.gs-bar'), 'starter tasks: a new player starts at zero, home shows the next step'); g.click('.gs-bar'); g.wait_for_timeout(300); ok(g.locator('#s-quest .qrow').count() == 13, 'starter tab lists 12 steps and the final reward')
    g.evaluate("()=>{const s=DC.Game.s;s.stats.pulls=1;DC.UI.RENDER.quest()}"); q = g.evaluate('DC.Game.s.gems'); g.click('[data-act=gsclaim][data-id=pull]'); ok(g.evaluate('DC.Game.s.gems') - q == 30 and g.evaluate("DC.Start.claim('pull')") is None and g.evaluate("DC.Start.claim('boss')") is None, 'claim once, only when done')
    t = g.evaluate("()=>{const s=DC.Game.s,q=s.gems;for(const m in s.prog)s.prog[m].cleared=5;s.owned.candy.lv=5;s.elemSeen={steam:1};s.team=['magician','crimson','mowei','candy'];DC.Teams.save(0);DC.Start.flag('luck');s.rh={n:1};s.wb={w:DC.WB.weekOf(),n:1};s.gear.equipped={candy:{weapon:'x'}};DC.Start.claimAll();const l=DC.Start.list().filter(x=>!x.claimed).map(x=>x.id),a=DC.Start.claimBonus(),b=DC.Start.claimBonus();DC.UI.RENDER.quest();return [l.join(),!!a,b,s.gems-q,DC.Start.over(),document.querySelectorAll('#s-quest .qtabs button').length]}")
    ok(t == ['', True, None, 470, True, 4], f'all steps can be finished, final reward once, the tab goes away {t}'); ok(not errs, f'no page errors {errs}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
