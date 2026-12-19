import json, os, sys
from playwright.sync_api import sync_playwright
res=[]
def chk(n,c,extra=''):
    res.append((n,bool(c))); print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    launch_args={'args':['--no-sandbox']}
    if os.environ.get('CHROMIUM_PATH'):
        launch_args['executable_path']=os.environ['CHROMIUM_PATH']
    b=p.chromium.launch(**launch_args)
    pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    chk('no page errors on load',not errs,errs)
    chk('module loaded',pg.evaluate("!!DC.EquipV2Draft && typeof DC.Equip.setSupport==='function'"))
    # Wait for and dismiss the delayed first-run tutorial overlay before navigation.
    pg.wait_for_timeout(2500)
    if pg.locator('#layer [data-act="tutskip"]').count():
        pg.locator('#layer [data-act="tutskip"]').click(); pg.wait_for_timeout(100)
    else:
        pg.evaluate("()=>{while(DC.UI.stack.length) DC.UI.closeTop(true)}")
    # Player-facing Equipment V2 hub is reachable from the primary navigation.
    pg.locator('#nav [data-to="gear"]').click(); pg.wait_for_timeout(100)
    chk('equipment hub navigation visible',pg.locator('#s-gear').evaluate("(e)=>e.classList.contains('on')"))
    chk('six equipment slots visible',pg.locator('#s-gear .eqv2-slot').count()==6)
    # Render a temporary V2 fixture and verify the set progress UI without persisting it.
    pg.evaluate("""()=>{
      const s=DC.Game.s,id=document.querySelector('#s-gear .eqv2-char.on')?.dataset.id;
      window.__gearRestore=s.gear;
      s.gear={version:2,items:{
        m1:{id:'m1',slot:'head',setId:'moonflower'},m2:{id:'m2',slot:'necklace',setId:'moonflower'},
        e1:{id:'e1',slot:'ring',setId:'ember'}
      },equipped:{[id]:{head:'m1',necklace:'m2',ring:'e1'}}};
      DC.UI.RENDER.gear();
    }""")
    chk('six set progress cards visible',pg.locator('#s-gear .eqv2-set-card').count()==6)
    moon=pg.locator('#s-gear .eqv2-set-card').filter(has_text='月影花冠')
    chk('set count and 2-piece threshold shown',moon.locator('strong').inner_text()=='2 / 6' and '2 件門檻' in moon.inner_text() and '件數達成' in moon.inner_text(),moon.inner_text())
    chk('set UI warns effects are not in combat', '不代表效果已套用戰鬥' in pg.locator('#s-gear .eqv2-set-note').inner_text())
    moon_crit=pg.evaluate("""()=>{
      const id=document.querySelector('#s-gear .eqv2-char.on')?.dataset.id;
      const spec=DC.Game.autoUnitSpec(id);
      const battle=DC.Game.makeBattle(1).battle;
      return {spec:spec.crit,battle:battle.allies.find(u=>u.id===id)?.critBase};
    }""")
    chk('Moonflower 2pc adds 5% crit in auto battle',abs(moon_crit['spec']-0.13)<1e-9 and abs(moon_crit['battle']-0.13)<1e-9,moon_crit)
    pg.evaluate("""()=>{
      const id=document.querySelector('#s-gear .eqv2-char.on')?.dataset.id;
      delete DC.Game.s.gear.equipped[id].necklace;
    }""")
    base_crit=pg.evaluate("""()=>{
      const id=document.querySelector('#s-gear .eqv2-char.on')?.dataset.id;
      const spec=DC.Game.autoUnitSpec(id), battle=DC.Game.makeBattle(1).battle;
      return {spec:spec.crit??null,battle:battle.allies.find(u=>u.id===id)?.critBase};
    }""")
    chk('Moonflower below 2 pieces keeps 8% battle base crit',base_crit['spec'] is None and abs(base_crit['battle']-0.08)<1e-9,base_crit)
    pg.evaluate("""()=>{
      const id=document.querySelector('#s-gear .eqv2-char.on')?.dataset.id;
      DC.Game.s.gear.equipped[id].necklace='m2';
    }""")
    pg.evaluate("()=>{DC.Game.s.gear=window.__gearRestore;DC.UI.RENDER.gear()}")
    chk('equipment inventory section visible',pg.locator('#s-gear .eqv2-inventory').count()==1)
    before_preview=pg.evaluate("()=>JSON.stringify({eqv:DC.Game.s.eqv||null,gear:DC.Game.s.gear||null,gold:DC.Game.s.gold,inv:DC.Game.s.inv})")
    pg.locator('#s-gear [data-act="eqv2preview"]').click(); pg.wait_for_timeout(100)
    chk('safe migration preview opens',pg.locator('#layer .eqv2-preview').count()==1)
    pg.locator('#layer [data-act="closeov"]').click(); pg.wait_for_timeout(100)
    after_preview=pg.evaluate("()=>JSON.stringify({eqv:DC.Game.s.eqv||null,gear:DC.Game.s.gear||null,gold:DC.Game.s.gold,inv:DC.Game.s.inv})")
    chk('preview leaves live save untouched',before_preview==after_preview)
    pg.locator('#nav [data-to="home"]').click(); pg.wait_for_timeout(100)
    # SSR isolation
    chk('SSR not in CFG.rar/RAR/DROP',pg.evaluate("""()=>{const s=JSON.stringify([DC.CFG.rar,DC.RAR||null,DC.Equip.DROP||null]);return !/SSR/.test(s)}"""))
    # setup save
    pg.evaluate("""()=>{const G=DC.Game,s=G.s;const ids=Object.keys(s.owned);window.__ids=ids;
      const [a,b]=ids; s.inv={r_rose:2,r_star:1,r_moon:2,spoon:1,fork:1}; s.eqLv={r_moon:2,spoon:3};
      const [A,B]=[a,b].sort(); s.owned[A].eq={r1:'r_moon',r2:'r_rose',w:'spoon'}; s.owned[B].eq={r1:'r_moon',r2:'r_moon',w:'spoon'}; s.gold=1000; G.save();}""")
    ids=sorted(pg.evaluate("__ids")[:2])  # migration priority = sorted char id
    print('chars',ids[:2])
    # flag OFF: renormalise, nothing changes
    r=pg.evaluate("()=>{DC.hubNorm(DC.Game.s);const s=DC.Game.s;return {eqv:s.eqv,gear:!!s.gear,gold:s.gold,eqLv:s.eqLv}}")
    chk('flag off: untouched',r['eqv'] is None if False else (r['eqv'] is None and not r['gear'] and r['gold']==1000 and r['eqLv']=={'r_moon':2,'spoon':3}),r)
    # flag ON via hubNorm
    pg.evaluate("DC.EquipV2Draft.flags.enabled=true")
    pg.evaluate('(x)=>{window.IDS=x}',ids)
    r=pg.evaluate("()=>{const s=DC.Game.s;DC.hubNorm(s);return JSON.parse(JSON.stringify({eqv:s.eqv,gold:s.gold,eqLv:s.eqLv,refund:s.eqRefund,g:s.gear,a:s.owned[IDS[0]].eq,b:s.owned[IDS[1]].eq}))}")
    g=r['g']
    chk('eqv=2 + refund in same state',r['eqv']==2 and r['gold']==1000+48000 and r['refund']['gold']==48000,(r['eqv'],r['gold']))
    chk('refund entries per id once',sorted(e['legacyId'] for e in r['refund']['entries'])==['r_moon','spoon'])
    rel=g['migration']['released']; chk('released written',{(x['slot'],x['item']) for x in rel}=={('w','spoon'),('r2','r_moon')},rel)
    chk('backup keeps old inv/eqLv/eq',g['migration']['backup']['inv']['r_moon']==2 and g['migration']['backup']['eqLv']['spoon']==3 and g['migration']['backup']['equipped'][ids[1]]['r2']=='r_moon')
    chk('total items == old inv total',len(g['items'])==7)
    sl={u['slot'] for u in g['items'].values() if u['legacyId'].startswith('r_')}
    chk('runes only earrings/relic',sl<={'earrings','relic'})
    chk('equipped map',g['equipped'][ids[0]]=={'ring':'legacy_spoon_001','earrings':'legacy_r_moon_001','relic':'legacy_r_rose_001'} and g['equipped'][ids[1]]=={'earrings':'legacy_r_moon_002'},g['equipped'])
    chk('legacy eq released; eqLv cleared',r['b']=={'r1':'r_moon'} and r['eqLv']=={})
    # V2 percentage main stats through Game.eqb -> charStats. Baseline MUST be "no equipment": the migrated save above
    # already equips legacy gear on this character, so using G.stats(id) as the baseline silently includes ~+7% atk / hp.
    stat_result=pg.evaluate("""([A,B])=>{
      const G=DC.Game,s=G.s,V=DC.EquipV2Draft,orig=s.gear,out={};
      const near=(x,y)=>Math.abs(x-y)<=1;
      const mk=(items,eqmap)=>{s.gear={version:2,items,equipped:eqmap};};
      const it=(id,slot,ms)=>({id,slot,mainStat:ms,rarity:'R',subStats:[],locked:false});
      mk({},{}); const base=G.stats(A), baseB=G.stats(B); out.base=base; out.noGearBonus=G.eqb(A);
      const c=DC.charById[A], o=G.owned(A);
      const oracle=(e)=>DC.charStats(c,o.lv,o.star,o.bt,e);
      const t=(ms)=>{mk({p:it('p','head',ms)},{[A]:{head:'p'}});return G.stats(A);};
      const h=t({hp:10}), a=t({atk:10}), d=t({def:10}), all=t({hp:10,atk:10,def:10});
      out.hp=[base.hp,h.hp,oracle({hp:.1}).hp]; out.atk=[base.atk,a.atk,oracle({atk:.1}).atk]; out.def=[base.def,d.def,oracle({def:.1}).def];
      out.ok_hp=h.hp===oracle({hp:.1}).hp&&near(h.hp,base.hp*1.1)&&h.atk===base.atk&&h.def===base.def;
      out.ok_atk=a.atk===oracle({atk:.1}).atk&&near(a.atk,base.atk*1.1)&&a.hp===base.hp&&a.def===base.def;
      out.ok_def=d.def===oracle({def:.1}).def&&near(d.def,base.def*1.1)&&d.hp===base.hp&&d.atk===base.atk;
      out.ok_all=all.hp===h.hp&&all.atk===a.atk&&all.def===d.def;
      out.unit_pct=G.eqb(A).hp===0.1&&JSON.stringify(t({hp:10}))!==undefined;   // 10 -> 0.1 (not 10 or 1000%)
      // replace: another item in the same slot
      mk({p:it('p','head',{hp:10}),q:it('q','head',{atk:20})},{[A]:{head:'p'}});
      const r1=G.stats(A); const rr=V.equip(s,A,'q'); if(rr.ok) s.gear=rr.save.gear; const r2=G.stats(A);
      out.ok_replace=rr.ok&&rr.replacedUid==='p'&&r1.hp>base.hp&&r2.hp===base.hp&&near(r2.atk,base.atk*1.2);
      // unequip restores baseline
      const ur=V.unequip(s,A,'head'); if(ur.ok) s.gear=ur.save.gear; out.ok_unequip=ur.ok&&JSON.stringify(G.stats(A))===JSON.stringify(base);
      // character switch: item on A must not leak onto B; moving it follows the item
      mk({p:it('p','head',{hp:10})},{[A]:{head:'p'}});
      out.ok_switch=JSON.stringify(G.stats(B))===JSON.stringify(baseB)&&G.stats(A).hp>base.hp;
      const mv=V.equip(s,B,'p'); if(mv.ok) s.gear=mv.save.gear; out.ok_move=JSON.stringify(G.stats(A))===JSON.stringify(base)&&G.stats(B).hp>baseB.hp;
      // reload round trip through JSON (what localStorage does)
      const snap=JSON.parse(JSON.stringify(s.gear)); const expect=G.stats(B).hp; s.gear=snap; out.ok_roundtrip=G.stats(B).hp===expect;
      // duplicate reference in a save: still counts per slot but validation helper must flag it elsewhere (atomic tests)
      // wrong-slot / out-of-range entries ignored
      mk({p:it('p','ring',{hp:10}),z:it('z','head',{hp:999})},{[A]:{head:'z',ring:'p'}}); out.ok_guard=G.eqb(A).hp===0.1 && G.eqb(A).atk===0;   // valid ring +10% counts; out-of-range head +999% ignored
      // legacy (V1) save path still works: no gear -> legacy eq bonus
      s.gear=undefined; const saveEq=s.owned[A].eq; s.owned[A].eq={w:'scepter'};
      out.ok_legacy=near(G.stats(A).atk,base.atk*1.08)&&G.eqb(A).atk===0.08; s.owned[A].eq=saveEq;
      s.gear=orig; return out;}""",ids)
    chk('V2 baseline (no gear) is exact',stat_result['noGearBonus']=={'hp':0,'atk':0,'def':0},stat_result['base'])
    for k in ['ok_hp','ok_atk','ok_def','ok_all','unit_pct','ok_replace','ok_unequip','ok_switch','ok_move','ok_roundtrip','ok_guard','ok_legacy']:
        chk('stat: '+k,stat_result[k],stat_result if not stat_result[k] else '')
    print('STAT DATA',{k:stat_result[k] for k in ['base','hp','atk','def']})
    # idempotent
    r2=pg.evaluate("()=>{const s=DC.Game.s;DC.hubNorm(s);return JSON.stringify([s.gold,s.gear])}")
    chk('re-run no double claim / reassign',json.loads(r2)[0]==49000 and json.loads(r2)[1]==g)
    # reload persistence
    pg.evaluate("DC.Game.save()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("DC.EquipV2Draft.flags.enabled=true")
    r3=pg.evaluate("()=>{const s=DC.Game.s;return JSON.stringify([s.eqv,s.gold,s.gear])}")
    chk('persisted across reload',json.loads(r3)[0]==2 and json.loads(r3)[1]==49000 and json.loads(r3)[2]==g)
    # substat determinism via module
    chk('substats reproducible',pg.evaluate("JSON.stringify(DC.EquipV2Draft.rollSubstats('UR','r_moon:1'))===JSON.stringify(DC.EquipV2Draft.rollSubstats('UR','r_moon:1')) && DC.EquipV2Draft.rollSubstats('UR','r_moon:1').length===4"))
    chk('uses game mulberry32',pg.evaluate("()=>{const a=DC.mulberry32(12345)(); return typeof a==='number'}"))
    # setSupport matrix
    m=pg.evaluate("()=>{const o={};for(const md of ['puzzle','chain','tap','auto']){o[md]={};const t=DC.Equip.setSupport(md);for(const k in t)o[md][k]=[t[k].two.active,t[k].four.active]}return o}")
    exp={'moonflower':[False,False],'ember':[True,False],'starmetal':[False,False],'rose':[True,False],'butterfly':[False,False],'whiteTea':[True,False]}
    chk('setSupport puzzle matches decisions',m['puzzle']==exp,m['puzzle'])
    chk('setSupport auto all on except none disabled',all(v==[True,True] for v in m['auto'].values()))
    # import path: raw old save with dirty items
    pg.evaluate("DC.EquipV2Draft.flags.enabled=false"); pg.evaluate('(x)=>{window.IDS=x}',ids)
    code=pg.evaluate("""async()=>{const s=DC.Game.s;delete s.eqv;delete s.gear;delete s.eqRefund;s.gold=5;s.inv={r_rose:2,r_moon:2,ghost:4,spoon:1};s.eqLv={r_moon:1,ghost:5};
      s.owned[IDS[0]].eq={r1:'r_moon',r2:'r_rose'};s.owned[IDS[1]].eq={r1:'r_moon',r2:'r_moon'};return await DC.Game.exportCode()}""")
    pg.evaluate("DC.EquipV2Draft.flags.enabled=true")
    ir=pg.evaluate("async c=>{const r=await DC.Game.importCode(c);const s=DC.Game.s;return {r,eqv:s.eqv,gold:s.gold,rel:s.gear&&s.gear.migration.released,n:s.gear&&Object.keys(s.gear.items).length}}",code)
    chk('import path migrates raw data',ir['eqv']==2 and ir['gold']==5+12000 and ir['n']==5 and len(ir['rel'])==1,ir)
    chk('no page errors overall',not errs,errs)
    b.close()
failed=[n for n,c in res if not c]
print(sum(1 for _,c in res if c),'/',len(res))
if failed:
    print('FAILED:', ', '.join(failed))
    sys.exit(1)
