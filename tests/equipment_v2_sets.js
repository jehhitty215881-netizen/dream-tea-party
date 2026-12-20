const V = require('../equipment-v2-draft.js');
const assert = require('assert');
const sets = ['moonflower','ember','starmetal','rose','butterfly','whiteTea'];
for (const setId of sets) {
  const save = { eqv:2, owned:{c1:{}}, gear:{version:2,items:{},equipped:{c1:{}}} };
  ['head','necklace','clothing','ring'].forEach((slot,i) => {
    const uid = 'set_' + i;
    save.gear.items[uid] = { id:uid, slot, rarity:'UR', setId, mainStat:{}, subStats:[], locked:false };
    save.gear.equipped.c1[slot] = uid;
  });
  const r = V.combatSetBonuses(save, 'c1', 'auto');
  assert.strictEqual(r.counts[setId], 4, setId + ' count');
  assert.strictEqual(r.active[setId + '4'], true, setId + ' four-piece active');
}
const twoPiece = {
  eqv:2, owned:{c1:{}},
  gear:{version:2,items:{
    a:{id:'a',slot:'head',setId:'starmetal'}, b:{id:'b',slot:'ring',setId:'starmetal'},
    c:{id:'c',slot:'necklace',setId:'butterfly'}, d:{id:'d',slot:'clothing',setId:'butterfly'}
  },equipped:{c1:{head:'a',ring:'b',necklace:'c',clothing:'d'}}}
};
const unsupported = V.combatSetBonuses(twoPiece, 'c1', 'auto');
assert.strictEqual(unsupported.active.starmetal2, true, 'two-piece energy regeneration is active in auto battle');
assert.strictEqual(unsupported.active.butterfly2, true, 'two-piece effect hit is active in auto battle');
assert.strictEqual(V.combatSetBonuses(twoPiece, 'missing', 'auto').counts.starmetal, undefined);
assert.strictEqual(V.setSupport('auto').starmetal.two.active, true);
assert.strictEqual(V.setSupport('auto').butterfly.two.active, true);
// Corrupt equipped references must not produce set bonuses in combat.
const corruptRefs = {
  eqv: 2, owned: { c1: {} },
  gear: { version: 2, items: {
    wrongId: { id: 'different-id', slot: 'head', setId: 'rose' },
    wrongSlot: { id: 'wrongSlot', slot: 'ring', setId: 'rose' },
    valid: { id: 'valid', slot: 'clothing', setId: 'rose' }
  }, equipped: { c1: { head: 'wrongId', necklace: 'wrongSlot', clothing: 'valid' } } }
};
const safe = V.combatSetBonuses(corruptRefs, 'c1', 'auto');
assert.deepStrictEqual(safe.counts, { rose: 1 });
assert.strictEqual(safe.active.rose2, false);
assert.strictEqual(safe.active.rose4, false);
console.log('equipment set resolver ok');
