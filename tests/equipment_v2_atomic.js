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
const v2Bonus = V.bonusForCharacter(s, 'a');
assert.deepStrictEqual(v2Bonus, { hp: 0, atk: 0.03, def: 0, critRate: 0, critDamage: 0, healingBonus: 0 });
s.owned.a.eq = {}; // V2 aggregation must not depend on legacy equipped fields.
assert.deepStrictEqual(V.bonusForCharacter(s, 'a'), { hp: 0, atk: 0.03, def: 0, critRate: 0, critDamage: 0, healingBonus: 0 });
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
// Invalid balances also fail closed without touching the save, including malformed strings.
s = { ...mk(), gold: 'not-a-number' }; before = JSON.stringify(s);
const malformedGold = V.commit(s, items, { max: 5, gold: { R: 2000 } });
assert.strictEqual(malformedGold.ok, false);
assert.strictEqual(malformedGold.err, 'invalid-gold-balance');
assert.strictEqual(JSON.stringify(s), before);
s = { ...mk(), gold: -1 }; before = JSON.stringify(s);
const invalidGold = V.commit(s, items, { max: 5, gold: { R: 2000 } });
assert.strictEqual(invalidGold.ok, false);
assert.strictEqual(invalidGold.err, 'invalid-gold-balance');
assert.strictEqual(JSON.stringify(s), before);
console.log('atomic ok');
