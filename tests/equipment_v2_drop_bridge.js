const V = require('../equipment-v2-draft.js');
const assert = require('assert');
const makeSave = () => ({ eqv: 2, owned: { c1: {} }, gear: { version: 2, items: {}, equipped: {}, nextUid: 1 } });
const spoon = { name: '木製茶匙', slot: 'w', rar: 'R', stat: { atk: 3 } };
let s = makeSave();
const one = V.grantLegacyDrop(s, 'spoon', spoon);
assert.strictEqual(one.ok, true);
assert.deepStrictEqual(one.uids, ['drop_00000001']);
assert.strictEqual(one.save.gear.items.drop_00000001.slot, 'ring');
assert.strictEqual(one.save.gear.items.drop_00000001.rarity, 'R');
assert.deepStrictEqual(one.save.gear.items.drop_00000001.mainStat, { atk: 3 });
assert.ok(!one.save.gear.items.drop_00000001.subStats.some(x => x.stat === 'atkPct'));
assert.strictEqual(s.gear.items.drop_00000001, undefined, 'must not mutate original save');

// Generated substats are numeric, deterministic, rarity-scaled percentage points,
// and never duplicate the item's corresponding main stat.
const generated = one.save.gear.items.drop_00000001.subStats;
assert.strictEqual(generated.length, V.SUBSTAT_COUNT.R);
assert.ok(generated.every(x => { const k = (V.SUBSTAT_SCALE || {})[x.stat] || (x.stat === 'reactDmg' ? 4 : 1); return Number.isFinite(x.value) && x.value >= 1.0 * k && x.value <= 1.5 * k; }));
assert.ok(generated.every(x => x.stat !== 'atkPct'));
assert.deepStrictEqual(V.rollSubstats('UR', 'stable-seed'), V.rollSubstats('UR', 'stable-seed'));
for (const [rarity, low, high] of [['R',1,1.5],['SR',1.5,2],['SSR',2,2.5],['UR',2.5,3]]) {
  const rolls = V.rollSubstats(rarity, 'range-' + rarity);
  assert.strictEqual(rolls.length, V.SUBSTAT_COUNT[rarity]);
  assert.ok(rolls.every(x => Number.isFinite(x.value) && x.value >= low && x.value <= high));
  assert.strictEqual(new Set(rolls.map(x => x.stat)).size, rolls.length);
}

const runes = V.grantLegacyDrop(one.save, 'r_rose', {
  name: '玫瑰符文', slot: 'rune', rar: 'R', stat: { atk: 2 }
}, 3);
assert.strictEqual(runes.ok, true);
assert.deepStrictEqual(runes.uids, ['drop_00000002', 'drop_00000003', 'drop_00000004']);
assert.deepStrictEqual(runes.uids.map(uid => runes.save.gear.items[uid].slot), ['relic', 'earrings', 'relic']);
assert.strictEqual(V.listItems(runes.save).total, 4);
assert.strictEqual(runes.save.gear.nextUid, 5);

const replay = V.grantLegacyDrop(runes.save, 'shawl', {
  name: '蕾絲披肩', slot: 'a', rar: 'SR', stat: { hp: 4 }
}, 2);
assert.strictEqual(replay.ok, true);
assert.deepStrictEqual(replay.uids, ['drop_00000005', 'drop_00000006']);
assert.strictEqual(replay.save.gear.items.drop_00000005.slot, 'clothing');
assert.strictEqual(replay.save.gear.items.drop_00000005.rarity, 'SR');
assert.strictEqual(replay.save.gear.items.drop_00000005.subStats.length, 2);

assert.strictEqual(V.grantLegacyDrop(makeSave(), 'spoon', spoon, 0).err, 'invalid-drop-count');
assert.strictEqual(V.grantLegacyDrop(makeSave(), 'bad', { slot: 'unknown', rar: 'R', stat: {} }).err, 'unmapped-legacy-slot');
assert.strictEqual(V.grantLegacyDrop(makeSave(), 'bad', { slot: 'w', rar: 'X', stat: {} }).err, 'invalid-legacy-rarity');
assert.strictEqual(V.grantLegacyDrop(makeSave(), 'bad', { slot: 'w', rar: 'R', stat: { critRate: 5 } }).err, 'invalid-legacy-main-stat');
assert.strictEqual(V.grantLegacyDrop(makeSave(), 'bad', { slot: 'w', rar: 'R', setId: 'unknown', stat: {} }).err, 'invalid-set-id');
const setDrop = V.grantLegacyDrop(makeSave(), 'spoon', { ...spoon, setId: 'moonflower' });
assert.strictEqual(setDrop.ok, true);
assert.strictEqual(setDrop.save.gear.items.drop_00000001.setId, 'moonflower');
assert.strictEqual(V.rollSetId(() => 0), 'moonflower');
assert.strictEqual(V.rollSetId(() => 0.999999), 'whiteTea');
assert.ok(Object.prototype.hasOwnProperty.call(V.SETS, V.rollSetId(() => 0.5)));

assert.strictEqual(V.grantLegacyDrop({}, 'spoon', spoon).err, 'v2-save-not-ready');
console.log('legacy drop bridge ok');
