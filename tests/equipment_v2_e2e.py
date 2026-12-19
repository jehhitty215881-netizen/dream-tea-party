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
    # V2 percentage main stats must pass through Game.eqb into the shared charStats path.
    stat_result=pg.evaluate("""id=>{const G=DC.Game,s=G.s,original=s.gear,base=G.stats(id);
      s.gear={version:2,items:{probe:{id:'probe',slot:'head',mainStat:{hp:10,atk:10,def:10}}},equipped:{[id]:{head:'probe'}}};
      const rawBonus=DC.EquipV2Draft.statBonus(s.gear,id), gameBonus=G.eqb(id);
      const boosted=G.stats(id);s.gear=original;
      return {hp:boosted.hp===Math.round(base.hp*1.1),atk:boosted.atk===Math.round(base.atk*1.1),def:boosted.def===Math.round(base.def*1.1),
        debug:{base,boosted,rawBonus,gameBonus,version:2,item:{id:'probe',slot:'head',mainStat:{hp:10,atk:10,def:10}}}};
    }""",ids[0])
    chk('V2 main stats affect shared character stats',all(stat_result.values()),stat_result)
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
    exp={'moonflower':[False,False],'ember':[True,False],'starmetal':[True,False],'rose':[True,False],'butterfly':[False,False],'whiteTea':[True,False]}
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
