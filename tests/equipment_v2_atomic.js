// node tests/equipment_v2_atomic.js — failure must leave the save untouched; refund gold-only
const V = require('../equipment-v2-draft.js'); const assert = require('assert');
const items = { spoon: { name: 'x', slot: 'w', rar: 'R', stat: { atk: 3 } } };
const mk = () => ({ gold: 10, inv: { spoon: 1 }, eqLv: { spoon: 2 }, owned: { a: { eq: { w: 'spoon' } } } });
let s = mk(), before = JSON.stringify(s);
const bad = Object.defineProperty(mk(), 'inv', { get() { throw new Error('boom'); }, enumerable: true });
const r0 = V.commit(bad, items, { max: 5, gold: { R: 2000 } }); assert(!r0.ok);
assert.strictEqual(bad.eqv, undefined); assert.strictEqual(bad.gold, 10); assert.strictEqual(bad.gear, undefined);
const r = V.commit(s, items, { max: 5, gold: { R: 2000 } }); assert(r.ok);
assert.strictEqual(s.gold, 10 + 2000 * 3); assert.strictEqual(s.eqv, 2); assert.deepStrictEqual(s.eqLv, {});
assert.deepStrictEqual(s.gear.migration.backup.eqLv, { spoon: 2 }); assert.strictEqual(s.inv.spoon, 1);
assert(!('duplicateCopies' in s.eqRefund)); assert.strictEqual(V.commit(s, items, { max: 5, gold: { R: 2000 } }).already, true);
assert.strictEqual(s.gold, 6010);
// A partial marker is corruption/partial migration: fail closed and never issue another refund.
for (const partial of [
  { ...mk(), eqv: 2 },
  { ...mk(), gear: { version: 2 } }
]) {
  const snapshot = JSON.stringify(partial);
  const result = V.commit(partial, items, { max: 5, gold: { R: 2000 } });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.err, 'inconsistent-migration-markers');
  assert.strictEqual(JSON.stringify(partial), snapshot);
}
// Gold cap: reject the entire migration instead of crediting a partial refund.
s = { ...mk(), gold: 999999999 }; before = JSON.stringify(s);
const capped = V.commit(s, items, { max: 5, gold: { R: 2000 } });
assert.strictEqual(capped.ok, false);
assert.strictEqual(capped.err, 'refund-exceeds-gold-cap');
assert.strictEqual(JSON.stringify(s), before);
// Exact-fit refund is valid and the ledger equals the amount actually credited.
s = { ...mk(), gold: 999994000 };
const exactFit = V.commit(s, items, { max: 5, gold: { R: 2000 } });
assert.strictEqual(exactFit.ok, true);
assert.strictEqual(s.gold, 1000000000);
assert.strictEqual(s.eqRefund.gold, 6000);
assert.strictEqual(s.gold - 999994000, s.eqRefund.gold);
// Invalid balances also fail closed without touching the save.
s = { ...mk(), gold: -1 }; before = JSON.stringify(s);
const invalidGold = V.commit(s, items, { max: 5, gold: { R: 2000 } });
assert.strictEqual(invalidGold.ok, false);
assert.strictEqual(invalidGold.err, 'invalid-gold-balance');
assert.strictEqual(JSON.stringify(s), before);

const gearSave = {
  owned: { a: {}, b: {} },
  gear: {
    version: 2,
    items: {
      sword: { id: 'sword', slot: 'ring', rarity: 'SR', locked: false },
      ring2: { id: 'ring2', slot: 'ring', rarity: 'R', locked: false },
      crown: { id: 'crown', slot: 'head', rarity: 'UR', locked: false }
    },
    equipped: { a: { ring: 'sword' } }
  }
};
assert.deepStrictEqual(V.equip(gearSave, 'b', 'crown').ok, true);
assert.deepStrictEqual(gearSave.gear.equipped.b.head, 'crown');
assert.deepStrictEqual(V.equip(gearSave, 'b', 'sword').ok, true);
assert.strictEqual(gearSave.gear.equipped.a, undefined);
assert.strictEqual(gearSave.gear.equipped.b.ring, 'sword');
assert.strictEqual(V.equip(gearSave, 'a', 'sword').ok, true);
const swap = V.equip(gearSave, 'a', 'ring2');
assert.strictEqual(swap.ok, true);
assert.strictEqual(swap.replaced, 'sword');
assert.strictEqual(gearSave.gear.equipped.a.ring, 'ring2');
assert.strictEqual(gearSave.gear.equipped.b.ring, undefined);
assert.strictEqual(V.unequip(gearSave, 'a', 'ring').uid, 'ring2');
assert.strictEqual(gearSave.gear.equipped.a, undefined);
assert.strictEqual(V.setLocked(gearSave, 'crown', true).locked, true);
assert.strictEqual(gearSave.gear.items.crown.locked, true);
const invalidSnapshot = JSON.stringify(gearSave);
assert.strictEqual(V.equip(gearSave, 'missing', 'crown').err, 'character-not-owned');
assert.strictEqual(V.equip(gearSave, 'a', 'missing').err, 'item-not-owned');
assert.strictEqual(V.unequip(gearSave, 'a', 'head').err, 'slot-empty');
assert.strictEqual(JSON.stringify(gearSave), invalidSnapshot);
const corruptGear = {
  owned: { a: {}, b: {} },
  gear: { version: 2, items: { sword: { id: 'sword', slot: 'ring' } }, equipped: { a: { ring: 'sword' }, b: { ring: 'sword' } } }
};
assert.strictEqual(V.equip(corruptGear, 'a', 'sword').err, 'duplicate-equipped-reference');


const statSave = {
  owned: { a: {} },
  gear: {
    version: 2,
    items: {
      weapon: { id: 'weapon', slot: 'ring', mainStat: { atk: 8 } },
      coat: { id: 'coat', slot: 'clothing', mainStat: { hp: 10, def: 6 } },
      wrongSlot: { id: 'wrongSlot', slot: 'head', mainStat: { atk: 99 } },
      invalid: { id: 'invalid', slot: 'head', mainStat: { atk: 1000 } }
    },
    equipped: { a: { ring: 'weapon', clothing: 'coat', necklace: 'wrongSlot', head: 'invalid' } }
  }
};
assert.deepStrictEqual(V.statBonus(statSave.gear, 'a'), { hp: 0.1, atk: 0.08, def: 0.06 });
assert.deepStrictEqual(V.statBonus(statSave.gear, 'missing'), { hp: 0, atk: 0, def: 0 });


const setGear = {
  version: 2,
  items: {
    m1: { id: 'm1', slot: 'head', setId: 'moonflower' },
    m2: { id: 'm2', slot: 'necklace', setId: 'moonflower' },
    m3: { id: 'm3', slot: 'clothing', setId: 'moonflower' },
    m4: { id: 'm4', slot: 'ring', setId: 'moonflower' },
    e1: { id: 'e1', slot: 'earrings', setId: 'ember' },
    e2: { id: 'e2', slot: 'relic', setId: 'ember' },
    wrong: { id: 'wrong', slot: 'head', setId: 'moonflower' },
    unknown: { id: 'unknown', slot: 'head', setId: 'not-a-set' }
  },
  equipped: {
    a: { head: 'm1', necklace: 'm2', clothing: 'm3', ring: 'm4', earrings: 'e1', relic: 'e2' },
    b: {}
  }
};
const setSnapshot = JSON.stringify(setGear);
assert.deepStrictEqual({ ...V.countEquippedSets(setGear, 'a') }, { moonflower: 4, ember: 2 });
assert.deepStrictEqual({ ...V.countEquippedSets(setGear, 'missing') }, {});
const autoSetEffects = V.equippedSetEffects(setGear, 'a', 'auto');
assert.strictEqual(autoSetEffects.moonflower.pieceCount, 4);
assert.deepStrictEqual(autoSetEffects.moonflower.effects.map(x => [x.threshold, x.active]), [[2, true], [4, true]]);
assert.strictEqual(autoSetEffects.ember.pieceCount, 2);
assert.deepStrictEqual(autoSetEffects.ember.effects.map(x => [x.threshold, x.active]), [[2, true]]);
const puzzleSetEffects = V.equippedSetEffects(setGear, 'a', 'puzzle');
assert.deepStrictEqual(puzzleSetEffects.moonflower.effects.map(x => [x.threshold, x.active]), [[2, false], [4, false]]);
assert.deepStrictEqual(puzzleSetEffects.ember.effects.map(x => [x.threshold, x.active]), [[2, true]]);
assert.deepStrictEqual(V.equippedSetEffects(setGear, 'a', 'unknown-mode').moonflower.effects.map(x => x.active), [false, false]);
assert.strictEqual(JSON.stringify(setGear), setSnapshot); // set evaluation is pure and read-only

// A corrupted item-to-slot reference and an unregistered set must not contribute to a set count.
const malformedSetGear = {
  version: 2,
  items: {
    item: { id: 'item', slot: 'head', setId: 'moonflower' },
    alien: { id: 'alien', slot: 'necklace', setId: 'not-a-set' }
  },
  equipped: { a: { necklace: 'item', ring: 'alien' } }
};
assert.deepStrictEqual({ ...V.countEquippedSets(malformedSetGear, 'a') }, {});

console.log('atomic ok');
