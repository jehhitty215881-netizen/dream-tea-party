#!/usr/bin/env python3
"""Unique mechanics of four URs (ur-mechanics.js) really work in all four modes."""
import json, os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
LIB = """window.T={pz(t,st,n){const D=DC,md=st==='drag'?'puzzle':st,P=new D.PZ.Puzzle({allies:t.map(i=>D.PZ.pzUnit(D.charById[i],60,0,1,0,null,md)),waves:D.PZ.makePuzzleStage(n||60).waves,seed:3,leader:t[0],style:st});P.enemies.forEach(e=>{e.maxHp=e.hp=1e12;e.shield=null;e.esh=null;e.cd=e.cdMax=99;e.sk=null});return P},
 au(t,n){const D=DC,b=new D.Battle({allies:t.map(i=>D.unitSpec(D.charById[i],60,0,1,0,null)),waves:D.makeStage(n||60).waves,seed:3,auto:true});return b},
 tough(b){for(const e of b.enemies){e.maxHp=e.hp=1e12;e.atk=1;e.esh=null;e._eshInit=true;e.barrier=null}for(const a of b.allies){a.maxHp=a.hp=1e9}},
 orb:i=>DC.PZ.orbOf(i),grp:(t,n)=>({t,n:n||3,enh:0,burn:0}),el:i=>DC.Elem.charEl(i)}"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1500); g.evaluate("DC.Game.s.nb=0;DC.First.sync();" + LIB)
    # 結伴
    r = g.evaluate("""()=>{const o={};for(const st of ['drag','chain','tap']){const P=T.pz(['stardeer','crimson','miaoyan','witch'],st),[a,b]=DC.UrMech.st(P).pair,gr=[T.grp(a.orb)];const on=P.yieldOf(gr,1).dmg.slice();DC.UR_OFF=true;const off=P.yieldOf(gr,1).dmg.slice();DC.UR_OFF=false;o[st]=[a.id||a.cid,b.id||b.cid,on[b.idx]>off[b.idx]*1.05,on[a.idx]===off[a.idx]]}return o}""")
    ok(all(v[:2] == ['crimson', 'miaoyan'] and v[2] and v[3] for v in r.values()), f'Paired Up: clearing one color makes the partner attack too {r}')
    r = g.evaluate("""()=>{const P=T.pz(['stardeer','crimson','miaoyan','witch'],'drag'),m=DC.UrMech.st(P);for(let i=0;i<3;i++)P._endTurn([],false);const gone=m.link;P.units[0].cd=0;P.cast(0);return [gone,m.link]}"""); ok(r == [0, 5], f'the pair fades after 3 turns and the ultimate renews it {r}')
    r = g.evaluate("""()=>{const b=T.au(['stardeer','crimson','miaoyan','witch']);b.peek();T.tough(b);b.drain();const u=b.allies[1],t=b.enemies[0];t.statuses=[];b.dealDamage(u,t,{mult:1},{});const e=b.drain();return [e.filter(x=>x.type==='dmg'&&x.src===u.uid).length>=2,e.some(x=>x.type==='text'&&x.text.startsWith('✦'))]}"""); ok(r == [True, True], f'auto: the paired character strikes twice and sets off a reaction alone {r}')
    # 聖誕倒數
    r = g.evaluate("""()=>{const o={};for(const st of ['drag','chain','tap']){const P=T.pz(['crimson','qqxmas','moon','witch'],st),m=DC.UrMech.st(P),n=m.xm;P.units.forEach(u=>u.cd=50);for(let i=0;i<n-1;i++)P._endTurn([],false);const before=P.units.map(u=>u.cd>0);P._endTurn([],false);o[st]=[n,before.every(Boolean),P.units.map(u=>u.cd>0).join()]}return o}""")
    ok(all(v[1] and v[2] == 'false,true,false,false' for v in r.values()), f"Countdown: at zero every teammate's ultimate is ready, her own is not {r}")
    r = g.evaluate("""()=>{const b=T.au(['crimson','qqxmas','moon','witch']);b.peek();T.tough(b);let f=null;for(let k=0;k<60&&!f;k++){const x=DC.UrMech.st(b).xm;b.allies.forEach(a=>a.energy=0);b.beginRound();if(x===1)f=b.allies.map(a=>a.energy===100);if(b.round>8)break}return [b.round,f]}"""); ok(r[1] == [True, False, True, True], f'auto: the countdown fills energy {r}')
    r = g.evaluate("""()=>{const P=T.pz(['crimson','qqxmas','moon','witch'],'tap'),m=DC.UrMech.st(P);m.xm=2;P.units[1].cd=0;P.cast(1);return m.xm}"""); ok(r == 2, 'casting again cannot restart or speed up a running countdown')
    # 合唱
    r = g.evaluate("""()=>{const o={};for(const st of ['drag','chain','tap']){const P=T.pz(['idolduo','crimson','miaoyan','witch'],st),orbs=[...new Set(P.units.map(u=>u.orb))],v=[];for(let n=1;n<=orbs.length;n++){DC.UrMech.st(P).set.clear();v.push(DC.UrMech.chorus(P,orbs.slice(0,n).map(t=>T.grp(t))))}const other=[0,1,2,3,4].find(x=>!orbs.includes(x));DC.UrMech.st(P).set.clear();v.push(DC.UrMech.chorus(P,[T.grp(orbs[0]),T.grp(other)]));o[st]=v}return o}""")
    ok(all(v[0] == 0 and v[-1] == 0 and all(x < y for x, y in zip(v[:-1], v[1:-1])) for v in r.values()), f'Chorus grows with every teammate color; other colors do not count {r}')
    r = g.evaluate("""()=>{const b=T.au(['idolduo','crimson','miaoyan','witch']);b.peek();const v=b.allies.map(u=>DC.UrMech.chorusA(b,u));const s=DC.UrMech.st(b);b.run(b.allies[0],[{k:'umStage',turns:5}],null,{skill:true});const d=DC.UrMech.chorusA(b,b.allies[0]);b.round++;return [v,d,DC.UrMech.chorusA(b,b.allies[0])]}"""); ok(r[0][0] == 0 and r[0][-1] > r[0][1] and abs(r[1] - 2 * r[0][-1]) < 1e-9 and r[2] == 0, f'auto: chorus builds up within a round, doubles on stage, resets next round {r}')
    # 星月同調
    r = g.evaluate("""()=>{const o={};for(const st of ['drag','chain','tap']){const P=T.pz(['qiqi','crimson','miaoyan','witch'],st),seq=[],hit=[];for(let k=0;k<5;k++){const el=DC.UrMech.moonAt(P,0);seq.push(el);const e=P.enemies[0];e.aura=null;e.esh=null;const ev=[];P._hit(ev,e,1000,1);hit.push(el==='wind'||(e.aura&&e.aura.el)===el);P._endTurn([],false)}o[st]=[seq.join()===[0,1,2,3,0].map(i=>T.el(P.units[i].id||P.units[i].cid)).join(),hit.every(Boolean)]}return o}""")
    ok(all(v == [True, True] for v in r.values()), f'Attunement: the element follows team order and every attack counts as it {r}')
    r = g.evaluate("""()=>{const P=T.pz(['qiqi','crimson','miaoyan','witch'],'drag'),u=P.units[1],a=P.atkOf(u);P._endTurn([],false);const c=P.atkOf(u);const b=T.au(['qiqi','crimson','miaoyan','witch']);b.peek();T.tough(b);const x=b.allies[1],a1=b.atkOf(x);b.round=2;const a2=b.atkOf(x);const e=b.enemies[0];e.statuses=[];b.dealDamage(b.allies[2],e,{mult:1},{});const au=(e.statuses.find(s=>s.t==='el')||{}).el;return [+(c/a).toFixed(2),+(a2/a1).toFixed(2),au===T.el('crimson')]}"""); ok(r == [1.5, 1.5, True], f'the teammate whose element is up hits harder, in puzzles and in auto {r}')
    r = g.evaluate("""()=>['stardeer','qqxmas','idolduo','qiqi'].every(id=>{const c=DC.charById[id],s=JSON.stringify([c.passive,c.skill,c.ult,DC.PZ.SK[id]]);return !/atkup|critup|"k":"buff"|"aura"/.test(s)&&DC.UrMech.charHTML(id).length>100&&!/undefined|NaN/.test(DC.UrMech.charHTML(id)+DC.PZ.describeSkill(id))})"""); ok(r, 'none of the four relies on a team-wide ATK boost any more, and each has a description')
    # 整場
    r = g.evaluate("""()=>{const out=[];for(const id of ['stardeer','qqxmas','idolduo','qiqi'])for(const m of ['auto','drag','chain','tap'])for(let k=0;k<3;k++){const t=['crimson',id,'moon','miaoyan'];let x;if(m==='auto'){x=T.au(t,40);x.runToEnd()}else{const D=DC,md=m==='drag'?'puzzle':m;x=new D.PZ.Puzzle({allies:t.map(i=>D.PZ.pzUnit(D.charById[i],60,0,1,0,null,md)),waves:D.PZ.makePuzzleStage(40).waves,seed:k+1,leader:t[0],style:m});D.Bots.playBoard(md,x,k+1)}out.push(x.result)}return out}"""); ok(all(x in ('win', 'lose') for x in r), f"full battles finish in all modes ({r.count('win')}/{len(r)} won)")
    # 畫面上的標籤
    g.evaluate("""(()=>{const s=DC.Game.s;for(const c of DC.CHARS)s.owned[c.id]={lv:60,star:2,sk:5,bt:0};for(const m in s.prog)s.prog[m].cleared=60;for(const k of ['puzzle','chain','tap','ult','battle'])DC.Game.tutDone(k);DC.UI.stack.slice().forEach(o=>DC.UI.close(o));s.team=['qiqi','idolduo','stardeer','qqxmas'];DC.PuzzleUI.start(12,null,'tap')})()"""); g.wait_for_timeout(1500)
    c = g.eval_on_selector_all('#pz-team .um-chip', 'e=>e.map(x=>x.innerText.replace(/\\s/g,""))'); ok(len(c) == 4 and '🎄4' in c and '🔗3' in c and any('♪' in x for x in c) and any('▸' in x for x in c), f'puzzle cards show the state {c}')
    g.evaluate("DC.PuzzleUI.stop();DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.go('home');DC.BattleUI.start(12)"); g.wait_for_timeout(2500); ok(g.locator('#s-battle .um-chip').count() >= 3, 'auto cards show it too')
    ok(errs == [], f'no page errors {errs[:2]}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
