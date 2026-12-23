const assert = require('assert');
global.DC = { charById: {
  c1: { id:'c1', role:'主C' },
  c2: { id:'c2', role:'輔助' },
  c3: { id:'c3', role:'副C' }
} };
const V = require('../equipment-v2-draft.js');

const makeSave = (items, equipped) => ({
  eqv:2, owned:{c1:{},c2:{},c3:{}}, gold:0, leaf:0,
  gear:{version:2,items:items||{},equipped:equipped||{},nextUid:1}
});
const item = (id, slot, rarity, extra={}) => Object.assign({
  id, name:id, slot, rarity, setId:null, mainStat:{}, subStats:[],
  locked:false, createdAt:1, source:'test'
},extra);

// Capacity is explicit: grants fail atomically instead of silently deleting an older/newer item.
{
  const items={}; for(let i=0;i<V.MAX_ITEMS;i++) items['g'+i]=item('g'+i,'head','R');
  const s=makeSave(items);
  const before=JSON.stringify(s);
  const r=V.grantItem(s,{slot:'head',rarity:'R',name:'overflow'},'overflow');
  assert.strictEqual(r.ok,false);
  assert.strictEqual(r.err,'inventory-full');
  assert.strictEqual(JSON.stringify(s),before);
  assert.deepStrictEqual(V.inventoryStatus(s),{ok:true,count:3000,limit:3000,remaining:0,nearLimit:true,full:true});
}

// Trim keeps equipped first, then locked, then rarity/newness; if protected pieces alone exceed the cap it refuses.
{
  const items={
    worn:item('worn','head','R',{createdAt:1}),
    locked:item('locked','head','R',{locked:true,createdAt:2}),
    rare:item('rare','head','UR',{createdAt:3}),
    old:item('old','head','R',{createdAt:0})
  };
  const s=makeSave(items,{c1:{head:'worn'}});
  const r=V.trimInventory(s,2);
  assert.strictEqual(r.ok,true);
  assert.deepStrictEqual(Object.keys(r.save.gear.items).sort(),['locked','worn']);
  assert.deepStrictEqual(r.removed.sort(),['old','rare']);
  const tooMany=makeSave({a:item('a','head','R',{locked:true}),b:item('b','head','R',{locked:true}),c:item('c','head','R')},{c1:{head:'c'}});
  assert.strictEqual(V.trimInventory(tooMany,2).err,'protected-items-exceed-limit');
}

// A legacy save whose migration would exceed the V2 cap is rejected atomically.
{
  const old={owned:{c1:{}},inv:{a:999,b:999,c:999,d:999},eqLv:{},gold:0};
  const defs={
    a:{name:'A',slot:'w',rar:'R',stat:{atk:1}},
    b:{name:'B',slot:'w',rar:'SR',stat:{atk:1}},
    c:{name:'C',slot:'w',rar:'UR',stat:{atk:1}},
    d:{name:'D',slot:'w',rar:'R',stat:{atk:1}}
  };
  const before=JSON.stringify(old);
  const preview=V.migratePreview(old,defs,{max:5,gold:{R:2000,SR:5000,UR:12000}});
  assert.ok(preview.report.created>V.MAX_ITEMS);
  assert.ok(preview.report.warnings.some(x=>x.startsWith('inventory-exceeds-cap:')));
  assert.strictEqual(V.commit(old,defs,{max:5,gold:{R:2000,SR:5000,UR:12000}}).err,'inventory-exceeds-cap');
  assert.strictEqual(JSON.stringify(old),before);
}

// Stage-drop bridge also refuses an over-cap reward without changing the save.
{
  const items={}; for(let i=0;i<V.MAX_ITEMS;i++) items['g'+i]=item('g'+i,'head','R');
  const s=makeSave(items);
  const before=JSON.stringify(s);
  const r=V.grantLegacyDrop(s,'legacy',{slot:'w',rar:'R',stat:{atk:1}},1);
  assert.strictEqual(r.ok,false);
  assert.strictEqual(r.err,'inventory-full');
  assert.strictEqual(JSON.stringify(s),before);
}

// Filtering includes the explicit no-set case and stable sort modes.
{
  const s=makeSave({
    a:item('a','head','R',{setId:'moonflower',createdAt:1,mainStat:{atk:1}}),
    b:item('b','head','UR',{setId:null,createdAt:3,mainStat:{atk:2}}),
    c:item('c','ring','SR',{setId:'rose',createdAt:2,mainStat:{atk:5}})
  });
  assert.deepStrictEqual(V.listItems(s,{setId:'none'}).items.map(x=>x.uid),['b']);
  assert.deepStrictEqual(V.listItems(s,{sort:'newest'}).items.map(x=>x.uid),['b','c','a']);
  assert.strictEqual(V.listItems(s,{slot:'head'}).total,2);
}

// Locked gear cannot be equipped, replaced or unequipped until explicitly unlocked.
{
  const s=makeSave({
    locked:item('locked','head','SR',{locked:true}),
    free:item('free','head','UR')
  },{c1:{ring:'ringLock'}});
  s.gear.items.ringLock=item('ringLock','ring','SR',{locked:true});
  assert.strictEqual(V.equip(s,'c1','locked').err,'locked');
  assert.strictEqual(V.unequip(s,'c1','ring').err,'locked');
  assert.strictEqual(V.equip(s,'c1','free').ok,true);
}

// Batch salvage is atomic and skips locked/equipped items.
{
  const s=makeSave({
    r:item('r','head','R'),
    sr:item('sr','ring','SR',{locked:true}),
    ur:item('ur','relic','UR')
  },{c1:{relic:'ur'}});
  const r=V.salvageMany(s,{});
  assert.strictEqual(r.ok,true);
  assert.deepStrictEqual(r.removed,['r']);
  assert.strictEqual(r.gold,800);
  assert.strictEqual(r.leaf,0);
  assert.ok(r.save.gear.items.sr && r.save.gear.items.ur);
  assert.ok(s.gear.items.r,'input save remains unchanged');
  assert.strictEqual(V.salvageMany(s,{rarity:'X'}).err,'rarity-not-salvageable');
}

// Preference scoring is deterministic and distinguishes offensive from support-oriented gear.
{
  const damage=item('damage','head','UR',{mainStat:{atk:10},subStats:[{stat:'critRate',value:12},{stat:'critDamage',value:20}]});
  const healing=item('healing','head','UR',{mainStat:{hp:10},subStats:[{stat:'healingBonus',value:15},{stat:'speed',value:10}]});
  assert.ok(V.scoreItem(damage,'主C','output')>V.scoreItem(healing,'主C','output'));
  assert.ok(V.scoreItem(healing,'輔助','support')>V.scoreItem(damage,'輔助','support'));
}

// Team optimization assigns each piece once, respects locked items, and can be undone safely.
{
  const s=makeSave({
    dmg:item('dmg','head','UR',{mainStat:{atk:10},subStats:[{stat:'critRate',value:12},{stat:'critDamage',value:20}]}),
    sup:item('sup','head','UR',{mainStat:{hp:10},subStats:[{stat:'healingBonus',value:15},{stat:'speed',value:10}]}),
    locked:item('locked','ring','SR',{locked:true,mainStat:{atk:3}})
  },{c1:{ring:'locked'}});
  const r=V.optimizeTeam(s,['c1','c2'],{preference:'output'});
  assert.strictEqual(r.ok,true);
  assert.strictEqual(V.validateOwnership(r.save).ok,true);
  const assigned=[r.save.gear.equipped.c1.head,r.save.gear.equipped.c2.head].filter(Boolean);
  assert.strictEqual(new Set(assigned).size,assigned.length);
  assert.strictEqual(r.save.gear.equipped.c1.ring,'locked');
  const restored=V.restoreOptimization(r.save,r.beforeGear,r.afterGear);
  assert.strictEqual(restored.ok,true);
  assert.strictEqual(JSON.stringify(restored.save.gear),JSON.stringify(s.gear));
  const changed=JSON.parse(JSON.stringify(r.save)); changed.gear.items.dmg.locked=true;
  assert.strictEqual(V.restoreOptimization(changed,r.beforeGear,r.afterGear).err,'save-changed-since-optimization');
  const one=V.optimizeCharacter(s,'c1',{preference:'survival'});
  assert.strictEqual(one.ok,true);
  assert.strictEqual(V.validateOwnership(one.save).ok,true);
}

// 2026-12-24 mode-aware optimizer: a complete 4-piece set beats slightly better loose pieces; other modes' sets are worth nothing.
{
  const slots=V.SLOTS.map(x=>x.id), items={};
  slots.slice(0,4).forEach(sl=>{ items['set_'+sl]=item('set_'+sl,sl,'SR',{setId:'tpBoss',mainStat:{atk:3}}); });
  slots.forEach(sl=>{ items['loose_'+sl]=item('loose_'+sl,sl,'SR',{setId:null,mainStat:{atk:4}}); });
  const s=makeSave(items,{}), n=r=>Object.values(r.save.gear.equipped.c1).filter(u=>u.startsWith('set_')).length;
  const tap=V.optimizeCharacter(s,'c1',{mode:'tap'}), pz=V.optimizeCharacter(s,'c1',{mode:'puzzle'});
  assert.strictEqual(tap.ok,true); assert.strictEqual(n(tap),4,'keeps the tap set together in tap mode'); assert.strictEqual(n(pz),0,'ignores it in puzzle mode');
  assert.strictEqual(V.validateOwnership(tap.save).ok,true); assert.ok(tap.scoreAfter>tap.scoreBefore);
  assert.strictEqual(V.optimizeCharacter(tap.save,'c1',{mode:'tap'}).changes.length,0,'already optimal: no churn');
  const team=V.optimizeTeam(s,['c1','c2'],{mode:'tap'}); assert.strictEqual(V.validateOwnership(team.save).ok,true);
  const lk=makeSave({a:item('a','ring','R',{locked:true,mainStat:{atk:1}}),b:item('b','ring','UR',{mainStat:{atk:8}})},{c1:{ring:'a'}});
  assert.strictEqual(V.optimizeCharacter(lk,'c1',{mode:'auto'}).save.gear.equipped.c1.ring||'a','a','locked gear stays');
}

// 2026-12-24 fusion: consumes only idle, unlocked pieces and charges gold once.
{
  const items={}; for(let i=0;i<7;i++) items['s'+i]=item('s'+i,'head','SR',{locked:i===0});
  const s=makeSave(items,{c1:{head:'s1'}}); s.gold=5000;
  const r=V.fuse(s,{rarity:'SR',setId:'ember',slot:'ring'},()=>0.5);
  assert.strictEqual(r.ok,true); assert.strictEqual(r.item.rarity,'UR'); assert.strictEqual(r.item.setId,'ember'); assert.strictEqual(r.item.slot,'ring');
  assert.strictEqual(r.save.gold,0); assert.ok(r.save.gear.items.s0&&r.save.gear.items.s1); assert.strictEqual(Object.keys(r.save.gear.items).length,3);
  assert.strictEqual(Object.keys(s.gear.items).length,7,'input save remains unchanged'); assert.strictEqual(V.validateOwnership(r.save).ok,true);
  assert.strictEqual(V.fuse(r.save,{rarity:'SR',setId:'ember',slot:'ring'}).err,'not-enough-gold');
  assert.strictEqual(V.fuse(Object.assign({},r.save,{gold:1e6}),{rarity:'SR',setId:'ember',slot:'ring'}).err,'not-enough-items');
  assert.strictEqual(V.fuse(s,{rarity:'SR',setId:'constructor',slot:'ring'}).err,'invalid-set-id');
  assert.strictEqual(V.fuse(s,{rarity:'toString',setId:'ember',slot:'ring'}).err,'invalid-gear-rarity');
}

console.log('equipment v2 quality pass ok');
