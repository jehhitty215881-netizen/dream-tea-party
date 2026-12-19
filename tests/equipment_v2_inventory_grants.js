const V = require('../equipment-v2-draft.js');
const assert = require('assert');
const save = {
  eqv: 2, owned: { c1: {} },
  gear: { version: 2, items: {}, equipped: {} }
};
const base = {
  name: '月影花冠・戒指', slot: 'ring', rarity: 'UR', setId: 'moonflower',
  mainStat: { atk: 8 }, subStats: [
    { stat: 'critRate', value: null }, { stat: 'speed', value: 2 }
  ], source: 'stage-drop'
};
const first = V.grantItem(save, base, 'drop_0001');
assert.strictEqual(first.ok, true);
assert.strictEqual(save.gear.items.drop_0001, undefined, 'grant must not mutate source save');
assert.strictEqual(first.save.gear.items.drop_0001.locked, false);
assert.strictEqual(first.save.gear.items.drop_0001.source, 'stage-drop');
assert.strictEqual(V.grantItem(first.save, base, 'drop_0001').err, 'duplicate-item-uid');
assert.strictEqual(V.grantItem(first.save, base, '').err, 'invalid-item-uid');
assert.strictEqual(V.grantItem(first.save, { ...base, slot: 'weapon' }, 'bad-slot').err, 'invalid-item-slot');
assert.strictEqual(V.grantItem(first.save, { ...base, rarity: 'X' }, 'bad-rarity').err, 'invalid-item-rarity');
assert.strictEqual(V.grantItem(first.save, { ...base, setId: 'unknown' }, 'bad-set').err, 'invalid-set-id');
assert.strictEqual(V.grantItem(first.save, { ...base, subStats: Array(5).fill({ stat: 'speed', value: null }) }, 'too-many').err, 'too-many-substats');
assert.strictEqual(V.grantItem(first.save, { ...base, subStats: [{ stat: 'speed', value: null }, { stat: 'speed', value: 1 }] }, 'duplicate-sub').err, 'invalid-substat');
assert.strictEqual(V.grantItem(first.save, { ...base, mainStat: { atk: 'NaN' } }, 'bad-main').err, 'invalid-main-stat');
assert.strictEqual(V.grantItem(first.save, { ...base, subStats: [{ stat: 'speed', value: 'NaN' }] }, 'bad-sub-value').err, 'invalid-substat-value');
const second = V.grantItem(first.save, {
  ...base, name: '赤焰茶晶・戒指', rarity: 'SR', setId: 'ember',
  subStats: [{ stat: 'hpPct', value: 1 }]
}, 'drop_0002');
assert.strictEqual(second.ok, true);
const all = V.listItems(second.save);
assert.strictEqual(all.ok, true);
assert.strictEqual(all.total, 2);
assert.deepStrictEqual(all.items.map(x => x.uid), ['drop_0001', 'drop_0002']);
assert.strictEqual(V.listItems(second.save, { rarity: 'UR' }).total, 1);
assert.strictEqual(V.listItems(second.save, { setId: 'ember' }).total, 1);
assert.strictEqual(V.listItems(second.save, { slot: 'ring', equipped: false }).total, 2);
assert.strictEqual(V.listItems({}).err, 'v2-save-not-ready');
console.log('inventory grants and listing ok');
