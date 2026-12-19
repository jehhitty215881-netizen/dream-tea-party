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


// V2 enhancement and salvage reuse established economy values, validate copy ownership,
// and never fabricate numeric substats from legacy null placeholders.
const v2 = {
  eqv: 2, gold: 50000, leaf: 0, owned: { c1: {} },
  gear: { version: 2, items: {
    target: { id: 'target', name: '月影戒指', slot: 'ring', rarity: 'UR', setId: 'moonflower', mainStat: { atk: 8 }, subStats: [{ stat: 'critRate', value: null }], locked: false },
    copy: { id: 'copy', name: '月影戒指', slot: 'ring', rarity: 'UR', setId: 'moonflower', mainStat: { atk: 8 }, subStats: [{ stat: 'speed', value: null }], locked: false },
    other: { id: 'other', name: '其他戒指', slot: 'ring', rarity: 'UR', setId: 'moonflower', mainStat: { atk: 8 }, subStats: [], locked: false },
    worn: { id: 'worn', name: '月影戒指', slot: 'ring', rarity: 'UR', setId: 'moonflower', mainStat: { atk: 8 }, subStats: [], locked: false },
    locked: { id: 'locked', name: '月影戒指', slot: 'ring', rarity: 'UR', setId: 'moonflower', mainStat: { atk: 8 }, subStats: [], locked: true },
    sr: { id: 'sr', name: '星海項鍊', slot: 'necklace', rarity: 'SR', setId: 'ember', mainStat: { hp: 5 }, subStats: [], locked: false },
    r: { id: 'r', name: '晨光頭飾', slot: 'head', rarity: 'R', setId: 'rose', mainStat: { def: 4 }, subStats: [], locked: false }
  }, equipped: { c1: { ring: 'worn' } } }
};
let beforeV2 = JSON.stringify(v2);
const blocked = JSON.parse(JSON.stringify(v2));
blocked.gear.items.copy.locked = true;
const blockedBefore = JSON.stringify(blocked);
assert.strictEqual(V.enhanceItem(blocked, 'target').err, 'copy', 'equipped and locked copies are not valid materials');
assert.strictEqual(JSON.stringify(blocked), blockedBefore, 'failed enhancement must not mutate blocked save');
assert.strictEqual(JSON.stringify(v2), beforeV2, 'failed enhancement must not mutate source save');
const enh1 = V.enhanceItem({ ...v2, gear: { ...v2.gear, equipped: {} } }, 'target');
assert.strictEqual(enh1.ok, true);
assert.strictEqual(enh1.level, 1);
assert.strictEqual(enh1.gold, 12000);
assert.strictEqual(enh1.save.gold, 38000);
assert.strictEqual(enh1.save.gear.items.target.enhancementLevel, 1);
assert.strictEqual(enh1.save.gear.items.copy, undefined, 'one matching spare copy is consumed');
assert.strictEqual(enh1.save.gear.items.target.subStats[0].value, null, 'enhancement does not invent substat rolls');
assert.strictEqual(V.statBonus({ ...enh1.save.gear, equipped: { c1: { ring: 'target' } } }, 'c1').atk, 0.096);
assert.strictEqual(V.enhanceItem({ ...enh1.save, gold: 0 }, 'target').err, 'gold');
const maxed = JSON.parse(JSON.stringify(enh1.save));
maxed.gear.items.target.enhancementLevel = 5;
assert.strictEqual(V.enhanceItem(maxed, 'target').err, 'max');
const lockedTarget = JSON.parse(JSON.stringify(v2));
lockedTarget.gear.items.target.locked = true;
assert.strictEqual(V.enhanceItem(lockedTarget, 'target').err, 'locked', 'locked target cannot be enhanced');

const salvageBase = JSON.parse(JSON.stringify(v2));
assert.strictEqual(V.salvageItem(salvageBase, 'worn').err, 'equipped');
assert.strictEqual(V.salvageItem(salvageBase, 'locked').err, 'locked');
const rSalvage = V.salvageItem(salvageBase, 'r');
assert.strictEqual(rSalvage.ok, true);
assert.strictEqual(rSalvage.gold, 800);
assert.strictEqual(rSalvage.save.gold, 50800);
assert.strictEqual(rSalvage.save.gear.items.r, undefined);
const srSalvage = V.salvageItem(salvageBase, 'sr');
assert.strictEqual(srSalvage.ok, true);
assert.strictEqual(srSalvage.leaf, 1);
assert.strictEqual(srSalvage.save.leaf, 1);
assert.strictEqual(V.salvageItem(salvageBase, 'target').ok, true);
assert.strictEqual(salvageBase.gear.items.target !== undefined, true, 'salvage is copy-on-write');
assert.strictEqual(V.salvageItem(salvageBase, 'other').ok, true);
console.log('V2 enhancement and salvage operations ok');
