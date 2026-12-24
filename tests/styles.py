#!/usr/bin/env python3
"""Playstyles (damage over time, focus fire, shield counter, lockdown, overheal, day & night, tea card gamble) and the three playstyle gear sets, in Auto and the Puzzle engine."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
JS = """()=>{const D=DC,S=D.Style,o={},SH=['anlilith','waterduo','candleduo','blackcat'],CT=['tatiduo','corwin','tang','lunap'],HE=['lunap','dessert','mermaid','xiang'],NO=['umi','moon','stardeer','bluerose'],lv=60;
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
 {const DT=['bookstore','blackcat','imp','candy'],BU=['llwings','xiang','tynan','lunap'],LU=['bluebox','selina','steam','umi'],C=D.STYLE_CFG,sum=b=>b.enemies.reduce((a,e)=>a+Math.max(0,e.hp),0);
  o.newOn=[S.active(DT).dot,S.active(BU).burst,S.active(LU).luck,S.active(NO).dot].map(Boolean);
  {const b=au(BU),u=b.allies[0],f=b.enemies[0];b.rng=()=>.5;const hit=()=>{f.statuses=[];const h=f.hp;b.dealDamage(u,f,{mult:1,noCrit:true,noElem:true},{});return h-f.hp};const a=hit();for(let i=0;i<9;i++)hit();o.focAuto=[hit()/a,1+C.burst.auto[0]*C.burst.auto[1],f._foc]}
  o.focPz=['drag','chain','tap'].map(m=>{const p=pz(BU,m),e=p.enemies[0];e.hp=e.maxHp=1e9;const hit=()=>{const h=e.hp;p._hit([],e,1000,0);return h-e.hp},a=hit();for(let i=0;i<12;i++)hit();return [hit()/a,1+C.burst[m][0]*C.burst[m][1]]});
  o.spread=['drag','chain','tap'].map(m=>{const p=pz(DT,m),ev=[],e=p.enemies[0],q=p.enemies[1];if(!q)return true;e.dots=[{dmg:100,turns:3}];e.hp=1;p._hit(ev,e,50,0);return !e.alive&&ev.some(x=>x.t==='spread')&&(q.dots||[]).length>0});
  o.luck=['drag','chain','tap'].map(m=>{const R={};const mk=(suit,lv)=>{const p=pz(LU,m);p._lk.suit=suit;p._lk.lv=lv;return p};
   {const p=mk('spade',1);R.first=p.luckInfo().can&&Math.abs(p.luckInfo().chance-.65)<1e-9;p.rng.next=()=>.99;const l1=p.gamble();const n=p.gamble();const ev=[];p._useCard(ev);R.lose=l1===false&&n===null&&p.buffs.some(b=>b.tag==='luck'&&b.val===-C.luck.bust)&&ev[0].bust&&!p.luckInfo().can;
    p._endTurn([],true);p.rng.next=()=>.99;const l2=p.gamble();p._endTurn([],true);p.rng.next=()=>.99;R.sure=[l2,p.luckInfo().chance,p.gamble(),p.luckInfo().luck,p.luckInfo().lv].join()}
   {const p=mk('spade',1);p.rng.next=()=>0;p.gamble();p.gamble();R.max=p.luckInfo().lv===4&&!p.luckInfo().can&&p.gamble()===null;p._useCard([]);R.spade=Math.abs(p.buffs.find(b=>b.tag==='luck').val-C.luck.atk*4)<1e-9;const n=p.buffs.length;p._useCard([]);R.once=p.buffs.length===n}
   {const p=mk('heart',2);p.hp=1000;p._useCard([]);R.heart=p.hp>1000&&Math.abs(p.buffs.find(b=>b.k==='guard'&&b.tag==='luck').pct-C.luck.guard*2)<1e-9}
   {const p=mk('diamond',2);for(const u of p.units)u.cd=3;p._useCard([]);R.dia=p.units.filter(u=>u.cd===2).length===2}
   {const p=mk('club',1),h=sum(p);p._useCard([]);R.club=sum(p)<h}
   {const p=mk('club',4);for(const e of p.enemies)e.hp=1;for(const u of p.units){u.cd=0;if('energy' in u)u.energy=100}let good=true;try{if(p.canCast(0))p.cast(0);for(let i=0;i<4;i++)p._endTurn([],false)}catch(e){good=String(e)}R.killAll=good}
   return R});
  {const run=pol=>{let g=0;for(let i=0;i<30;i++){const b=au(LU);b.luckPol=pol;const s=i*37+1;let q=s;b.rng=()=>(q=(q*16807)%2147483647)/2147483647;b.beginRound();const e=b.ev.filter(x=>x.type==='luck').pop();if(e.lv>1||e.bust)g++}return g};o.pol=[run('safe'),run('smart'),run('allin')]}
  o.noLuck=pz(NO,'drag').luckInfo()}
 const pz0=(off)=>{D.STYLE_OFF=off;const P=pz(NO,'drag');D.Bots.playBoard('puzzle',P,3);D.STYLE_OFF=false;return [P.hp,P.stats.moves,P.result].join()};o.same=pz0(true)===pz0(false);return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1500); r = g.evaluate(JS); A = r['active']
    ok(r['members'], 'every listed member exists, summoners really summon'); ok(A[0]['shield'] and A[1]['ctrl'] and A[2]['heal'] and not any(A[3].values()) and not any(A[4].values()), f'three members switch a playstyle on {A}'); ok(min(r['info']) >= 3, f'example teams are valid {r["info"]}')
    ok(r['counter'][0] > 0 and r['counter'][0] <= r['counter'][1] * 1.06 and r['counter'][2] and r['counterOff'] == 0, f'auto: blocked damage strikes back {r["counter"]}'); ok(abs(r['ctrl'][0] - 1 - r['ctrl'][1]) < .02, f'auto: controlled enemies take more {r["ctrl"]}'); ok(r['exe'] == [False, True], 'auto: a controlled enemy at low HP is executed')
    ok(r['over'] > 1000 and r['cfgKept'] == .3, f'auto: overheal becomes damage, global setting restored {r["over"]}'); ok(r['puppet'] == ['茶會布偶'] and r['echo'] == 1 and abs(r['give'] - 1.2) < .001, f'auto: set effects {r["puppet"]} {r["echo"]} {r["give"]}'); ok(all(all(x.values()) for x in r['pz']), f'puzzle / chain / tap: all effects {r["pz"]}')
    ok(r['duskOn'] == [1, 0, 0], f'day & night needs four light / dark members with both sides {r["duskOn"]}'); ok(r['duskAuto'] == ['night', 'day', 2, True, True], f'auto: ultimates switch day and night, both bursts fire {r["duskAuto"]}')
    ok(all(x[0] == [['night', .6]] and x[1] == 0 and x[2] == 2 and x[3] == [['day', 1.5]] and x[4] == 'day' and x[5][0] > 0 and x[5][1] == 0 for x in r['duskPz']), f'orbs switch the phase, waiting charges the burst, one burst a turn {r["duskPz"]}')
    ok(all(x[1] == 'ok' and x[2] for x in r['sets']) and r['grant'] and r['fit'], f'sets: dungeon, text, drops, auto-equip value {r["sets"]}'); ok(r['same'], 'teams without a playstyle play exactly as before')
    ok(r['newOn'] == [True, True, True, False], f'damage over time, focus fire and tea cards switch on {r["newOn"]}'); ok(abs(r['focAuto'][0] - r['focAuto'][1]) < .03 and all(abs(a - b) < .03 for a, b in r['focPz']), f'focus fire stacks to its cap {r["focAuto"]} {r["focPz"]}'); ok(all(r['spread']), 'a fallen enemy spreads its damage over time')
    ok(all(all(v is True for k, v in x.items() if k != 'sure') and x['sure'] == 'false,1,true,0,2' for x in r['luck']), f'tea cards: odds, loss, sure win after two losses, suits, cap {r["luck"]}'); ok(r['pol'][0] == 0 and r['pol'][1] == r['pol'][2] == 30 and r['noLuck'] is None, f'auto follows the gambling style {r["pol"]}')
    g.evaluate("()=>{const s=DC.Game.s;for(const c of DC.CHARS)s.owned[c.id]=s.owned[c.id]||{lv:1,star:0,sk:1,bt:0};DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.ACT.styleinfo()}"); g.wait_for_timeout(300); g.click('[data-act=styleteam][data-k=ctrl]'); g.wait_for_timeout(300)
    ok(g.evaluate("DC.Game.s.team.join()") == 'tatiduo,corwin,tang,lunap' and '控場處刑 ✓' in g.inner_text('.sty-team'), 'apply an example team from the guide'); g.evaluate("()=>{const s=DC.Game.s;s.team=['bluebox','selina','candy'];DC.UI.go('team')}"); g.wait_for_timeout(300); g.click('#s-team [data-act=styf][data-f=luck]'); g.wait_for_timeout(200)
    ids = lambda q: g.evaluate("q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent).map(e=>e.dataset.id)", q); mem = lambda k: set(g.evaluate("k=>DC.Style.MEMBERS[k]", k))
    ok(set(ids('#s-team .grid .card')) == mem('luck') and '2/3' in g.inner_text('#s-team .sty-hint'), 'team page: playstyle filter and progress'); g.click('#s-team [data-act=styf][data-f=luck]'); g.wait_for_timeout(200); ok(len(ids('#s-team .grid .card')) == 60, 'tap again to clear')
    g.evaluate("DC.UI.ACT.pickteam({slot:3})"); g.wait_for_timeout(300); g.click('[data-act=pickf][data-f=dot]'); ok(set(ids('.pick-card')) == mem('dot'), 'member picker: playstyle filter'); g.evaluate("DC.UI.closeTop()")
    g.evaluate("DC.UI.ACT.styleinfo()"); g.wait_for_timeout(300); g.click('[data-act=stylefind][data-k=shield]'); g.wait_for_timeout(300); ok(set(ids('#s-team .grid .card')) == mem('shield'), 'guide: Find opens the filtered list')
    g.evaluate("DC.UI.go('dex')"); g.wait_for_timeout(300); g.click('#s-dex [data-act=styf][data-f=dusk]'); g.wait_for_timeout(200); ok(set(ids('#s-dex .grid .card')) == mem('dusk'), 'collection: playstyle filter')
    ok(not errs, f'no page errors {errs}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
