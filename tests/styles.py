#!/usr/bin/env python3
"""Playstyles (shield counter, lockdown, overheal) and the three playstyle gear sets, in Auto and the Puzzle engine."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
JS = """()=>{const D=DC,S=D.Style,o={},SH=['anlilith','waterduo','candleduo','blackcat'],CT=['tatiduo','corwin','tang','lunap'],HE=['lunap','dessert','mermaid','xiang'],NO=['umi','xiang','crimson','moon'],lv=60;
 o.members=Object.values(S.MEMBERS).flat().every(id=>D.charById[id])&&S.PETS.every(id=>JSON.stringify(D.charById[id]).includes('familiar'));
 o.active=[SH,CT,HE,NO,HE.slice(0,2)].map(t=>S.active(t)); o.info=Object.keys(S.INFO).map(k=>S.count(S.INFO[k].t,k));
 const au=(t,sb,n)=>{const b=new D.Battle({allies:t.map(id=>Object.assign(D.unitSpec(D.charById[id],lv,0,1,0,null),sb&&sb[id]?{setBonuses:sb[id]}:{})),waves:D.makeStage(n||21).waves.map(w=>w.map(e=>Object.assign({},e,{maxHp:e.maxHp*50,barrier:null,eshield:null}))),seed:5,auto:true});b.ev=[];const e0=b.emit.bind(b);b.emit=e=>{b.ev.push(e);return e0(e)};return b};
 {const b=au(SH),u=b.allies[0],f=b.enemies[0];const h=f.hp;u.statuses=[{t:'shield',key:'x',amt:500,dur:9,val:0,stacks:1}];b.hurt(u,300,{src:f,kind:'hit'});o.counter=[Math.round((h-f.hp)/300*10)/10,D.STYLE_CFG.auto.shield.back,u.hp===u.maxHp];
  D.STYLE_OFF=true;const c=au(SH),v=c.allies[0],g=c.enemies[0],h2=g.hp;v.statuses=[{t:'shield',key:'x',amt:500,dur:9,val:0,stacks:1}];c.hurt(v,300,{src:g,kind:'hit'});o.counterOff=h2-g.hp;D.STYLE_OFF=false}
 {const hit=(k,sb)=>{const b=au(CT,sb),u=b.allies[3],f=b.enemies[0];if(k)f.statuses=[{t:k,key:k,dur:9,val:.3,stacks:1}];else f.statuses=[];b.rng=()=>.5;const h=f.hp;b.dealDamage(u,f,{mult:1,noCrit:true,noElem:true},{});return h-f.hp};o.ctrl=[hit('slow')/hit(null),D.STYLE_CFG.auto.ctrl.dmg];
  const b=au(CT),f=b.enemies[0];f.statuses=[{t:'stop',key:'s',dur:9,turns:2,val:0,stacks:1}];f.hp=Math.round(f.maxHp*.15);b.dealDamage(b.allies[0],f,{mult:.0001,noCrit:true,noElem:true},{});o.exe=[f.alive,b.ev.some(e=>/處刑/.test(e.text||''))]}
 {const b=au(HE),u=b.allies[0],h=b.enemies.reduce((a,e)=>a+e.hp,0);for(const a of b.allies)a.hp=a.maxHp;b.heal(u,u,1000,{kind:'skill'});o.over=h-b.enemies.reduce((a,e)=>a+e.hp,0);o.cfgKept=D.CFG.autoOverHeal}
 {const s={umi:{stSummon2:true,stSummon4:true}},b=au(NO,s);o.puppet=b.allies[0].familiars.map(f=>f.name);const c=au(NO,{umi:{stChase2:true,stChase4:true}}),n=c.ev.filter(e=>e.fam==='✧').length;c.encoreHit(c.allies[0]);o.echo=c.ev.filter(e=>e.fam==='✧').length-n;
  const d=au(SH,{anlilith:{stShield2:true}}),e=au(SH),g=x=>{const u=x.allies[0];u.statuses=[];x.doEffect(u,{k:'shield',to:'self',mult:1},null,{});return u.statuses.find(q=>q.t==='shield').amt};o.give=g(d)/g(e)}
 const pz=(t,style,sb)=>new D.PZ.Puzzle({allies:t.map(id=>{const u=D.PZ.pzUnit(D.charById[id],lv,0,1,0,null,style==='drag'?'puzzle':style);if(sb&&sb[id])u.setBonuses=sb[id];return u}),waves:D.PZ.makePuzzleStage(21).waves.map(w=>w.map(e=>Object.assign({},e,{shield:null,eshield:null,maxHp:e.maxHp*50}))),seed:5,style});
 o.pz=['drag','chain','tap'].map(m=>{const r={};{const p=pz(SH,m),e=p.enemies[0],ev=[];p.buffs.push({k:'guard',pct:.5,turns:3});const h=e.hp;p._actor=e;p._teamHit(ev,100);p._actor=null;r.counter=ev.some(x=>x.t==='counter')&&h>e.hp}
  {const p=pz(CT,m),e=p.enemies[0],ev=[];e.dlyT=p.turn;e.hp=Math.round(e.maxHp*.1);p._hit(ev,e,1,0);r.exe=!e.alive&&ev.some(x=>x.t==='execute')}
  {const p=pz(HE,m),h=p.enemies.reduce((a,e)=>a+e.hp,0);p._heal([],1000,null);r.over=h-p.enemies.reduce((a,e)=>a+e.hp,0)>300}
  {const p=pz(NO,m,{umi:{stSummon4:true}}),ev=[];p._endTurn(ev,false);r.pup=ev.some(x=>x.t==='puppet')} return r});
 const V=D.EquipV2Draft;o.sets=V.STYLE_SET_IDS.map(id=>[V.SETS[id].name,D.Dungeon.can(id,1),D.UI.gearSetText(id,2).length>5]);const s=D.Game.s;const z=V.grantGear(s,{rarity:'UR',setId:'stChase',source:'dungeon'},Math.random);o.grant=z.ok&&Object.values(z.save.gear.items).some(i=>i.setId==='stChase');
 {const mk=(id,mode)=>V.fitSetValue(id,4,{mode,preference:'balanced',once:{},cats:new Set(['guard']),dps:true,pet:false,chase:false,ctrl:false,el:null});o.fit=V.STYLE_SET_IDS.every(id=>['auto','puzzle','chain','tap'].every(m=>mk(id,m)>0))}
 {const DU=['tang','llwings','witch','candy'];o.duskOn=[S.active(DU).dusk,S.active(['tang','llwings','corwin','roka']).dusk,S.active(['tang','llwings','witch','umi']).dusk];
  const b=au(DU);b.beginRound();const hp=()=>b.enemies.reduce((a,e)=>a+e.hp,0),u=b.allies[0],w=b.allies[2];for(const a of b.allies)a.energy=100;const h=hp();b.rng=()=>.5;const f0=b.ev.length;b.castUlt(u);const p1=b._ph.s;w.energy=100;for(const a of b.allies)a.hp=Math.round(a.maxHp*.5);b.castUlt(w);o.duskAuto=[p1,b._ph.s,b.ev.slice(f0).filter(e=>e.type==='phase').length,b.ev.slice(f0).some(e=>e.fam==='🌙'),b.ev.slice(f0).some(e=>e.type==='heal'&&e.kind==='dawn')];
  o.duskPz=['drag','chain','tap'].map(m=>{const p=pz(DU,m),go=(t,n)=>{const ev=[];p._settle(ev,{rounds:[{groups:[{t,n,cells:[],enh:0,burn:0}],cleared:Array(n).fill([0,0]),moves:[],spawns:[],combos:1}],combos:1},true);return ev.filter(e=>e.t==='phase').map(e=>[e.to,e.power])};
   const a=go(4,3),n0=p._ph.n;go(0,3);go(0,3);const n2=p._ph.n,c=go(2,4);const s0=p._ph.s;const t0=p.turn;const ev=[];p._afterClear(ev,[{t:4,n:3}]);p._afterClear(ev,[{t:2,n:3}]);return [a,n0,n2,c,s0,ev.map(e=>e.power).filter((x,i)=>ev[i].t==='phase')]})}
 const pz0=(off)=>{D.STYLE_OFF=off;const P=pz(NO,'drag');D.Bots.playBoard('puzzle',P,3);D.STYLE_OFF=false;return [P.hp,P.stats.moves,P.result].join()};o.same=pz0(true)===pz0(false);return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1500); r = g.evaluate(JS); A = r['active']
    ok(r['members'], 'every listed member exists, summoners really summon'); ok(A[0]['shield'] and A[1]['ctrl'] and A[2]['heal'] and not any(A[3].values()) and not any(A[4].values()), f'three members switch a playstyle on {A}'); ok(min(r['info']) >= 3, f'example teams are valid {r["info"]}')
    ok(r['counter'][0] > 0 and r['counter'][0] <= r['counter'][1] * 1.06 and r['counter'][2] and r['counterOff'] == 0, f'auto: blocked damage strikes back {r["counter"]}'); ok(abs(r['ctrl'][0] - 1 - r['ctrl'][1]) < .02, f'auto: controlled enemies take more {r["ctrl"]}'); ok(r['exe'] == [False, True], 'auto: a controlled enemy at low HP is executed')
    ok(r['over'] > 1000 and r['cfgKept'] == .3, f'auto: overheal becomes damage, global setting restored {r["over"]}'); ok(r['puppet'] == ['茶會布偶'] and r['echo'] == 1 and abs(r['give'] - 1.2) < .001, f'auto: set effects {r["puppet"]} {r["echo"]} {r["give"]}'); ok(all(all(x.values()) for x in r['pz']), f'puzzle / chain / tap: all effects {r["pz"]}')
    ok(r['duskOn'] == [1, 0, 0], f'day & night needs four light / dark members with both sides {r["duskOn"]}'); ok(r['duskAuto'] == ['night', 'day', 2, True, True], f'auto: ultimates switch day and night, both bursts fire {r["duskAuto"]}')
    ok(all(x[0] == [['night', .6]] and x[1] == 0 and x[2] == 2 and x[3] == [['day', 1.5]] and x[4] == 'day' and x[5][0] > 0 and x[5][1] == 0 for x in r['duskPz']), f'orbs switch the phase, waiting charges the burst, one burst a turn {r["duskPz"]}')
    ok(all(x[1] == 'ok' and x[2] for x in r['sets']) and r['grant'] and r['fit'], f'sets: dungeon, text, drops, auto-equip value {r["sets"]}'); ok(r['same'], 'teams without a playstyle play exactly as before')
    g.evaluate("()=>{const s=DC.Game.s;for(const c of DC.CHARS)s.owned[c.id]=s.owned[c.id]||{lv:1,star:0,sk:1,bt:0};DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.ACT.styleinfo()}"); g.wait_for_timeout(300); g.click('[data-act=styleteam][data-k=ctrl]'); g.wait_for_timeout(300)
    ok(g.evaluate("DC.Game.s.team.join()") == 'tatiduo,corwin,tang,lunap' and '控場處刑 ✓' in g.inner_text('.sty-team'), 'apply an example team from the guide'); ok(not errs, f'no page errors {errs}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
