// node tests/equipment_v2_inventory.js
const V = require('../equipment-v2-draft.js');
const assert = require('assert');
const fixture = () => ({
  eqv: 2,
  owned: { c1: {}, c2: {} },
  gear: {
    version: 2,
    items: {
      ringA: { id: 'ringA', slot: 'ring', rarity: 'UR', mainStat: { atk: 5 }, subStats: [{ stat: 'critRate', value: null }], locked: false },
      ringB: { id: 'ringB', slot: 'ring', rarity: 'SR', mainStat: { atk: 3 }, subStats: [{ stat: 'critRate', value: 2 }], locked: false },
      helm: { id: 'helm', slot: 'head', rarity: 'R', mainStat: { hp: 4 }, subStats: [], locked: false }
    },
    equipped: { c1: { ring: 'ringA' } }
  }
});
let s = fixture(), before = JSON.stringify(s);
assert.deepStrictEqual(V.validateOwnership(s), { ok: true, errors: [] });

// Equipping an item replaces the occupied slot, keeps both items in inventory,
// and does not mutate the caller's save.
let r = V.equip(s, 'c1', 'ringB');
assert.strictEqual(r.ok, true);
assert.strictEqual(r.replacedUid, 'ringA');
assert.strictEqual(r.save.gear.equipped.c1.ring, 'ringB');
assert.ok(r.save.gear.items.ringA && r.save.gear.items.ringB);
assert.strictEqual(JSON.stringify(s), before);

// The same UID can be moved to another owned character, never duplicated.
r = V.equip(r.save, 'c2', 'ringB');
assert.strictEqual(r.ok, true);
assert.deepStrictEqual(r.movedFrom, { characterId: 'c1', slot: 'ring' });
assert.strictEqual(r.save.gear.equipped.c1, undefined);
assert.strictEqual(r.save.gear.equipped.c2.ring, 'ringB');
assert.deepStrictEqual(V.validateOwnership(r.save), { ok: true, errors: [] });

// Unequip returns the item to inventory (items remain in the owned item map).
let u = V.unequip(r.save, 'c2', 'ring');
assert.strictEqual(u.ok, true);
assert.strictEqual(u.uid, 'ringB');
assert.strictEqual(u.save.gear.equipped.c2, undefined);
assert.ok(u.save.gear.items.ringB);
assert.strictEqual(V.unequip(u.save, 'c2', 'ring').err, 'slot-empty');

// Lock/unlock is copy-on-write and rejects unknown UIDs or non-boolean values.
let l = V.setLocked(u.save, 'ringA', true);
assert.strictEqual(l.ok, true);
assert.strictEqual(l.save.gear.items.ringA.locked, true);
assert.strictEqual(u.save.gear.items.ringA.locked, false);
assert.strictEqual(V.setLocked(l.save, 'ringA', false).save.gear.items.ringA.locked, false);
assert.strictEqual(V.setLocked(l.save, 'ghost', true).err, 'item-not-owned');
assert.strictEqual(V.setLocked(l.save, 'ringA', 1).err, 'invalid-lock-value');

// Comparison only accepts same-slot equipment; null substats are not fabricated.
const cmp = V.compareItems(s, 'ringA', 'ringB');
assert.strictEqual(cmp.ok, true);
assert.deepStrictEqual(cmp.delta, { atk: -2, critRate: 2 });
assert.strictEqual(V.compareItems(s, 'ringA', 'helm').err, 'slot-mismatch');

// Corrupt duplicate references fail closed before any operation.
const corrupt = fixture();
corrupt.gear.equipped.c2 = { ring: 'ringA' };
assert.strictEqual(V.validateOwnership(corrupt).ok, false);
assert.strictEqual(V.equip(corrupt, 'c1', 'ringB').err, 'equipment-ownership-corrupt');
assert.strictEqual(V.unequip(corrupt, 'c1', 'ring').err, 'equipment-ownership-corrupt');

// Combat stat bridge must share strict V2 UID/slot/value validation.
const statSave = fixture();
statSave.gear.items.badUid = { id: 'not-badUid', slot: 'head', mainStat: { atk: 90 } };
statSave.gear.items.badSlot = { id: 'badSlot', slot: 'ring', mainStat: { hp: 90 } };
statSave.gear.items.badValue = { id: 'badValue', slot: 'head', mainStat: { def: 101 } };
statSave.gear.equipped.c1.head = 'badUid';
statSave.gear.equipped.c1.necklace = 'badSlot';
statSave.gear.equipped.c1.clothing = 'badValue';
assert.deepStrictEqual(V.bonusForCharacter(statSave, 'c1'), { hp: 0, atk: 0.05, def: 0, speed: 0, critRate: 0, critDamage: 0, effectHit: 0, effectResist: 0, energyRegen: 0, healingBonus: 0 });
assert.deepStrictEqual(V.bonusForCharacter(statSave, 'missing'), { hp: 0, atk: 0, def: 0, speed: 0, critRate: 0, critDamage: 0, effectHit: 0, effectResist: 0, energyRegen: 0, healingBonus: 0 });

// Approved numeric combat substats are aggregated as percentage ratios; null values stay inert.
const substatSave = fixture();
substatSave.gear.items.ringA.subStats = [
  { stat: 'critRate', value: 5 },
  { stat: 'critDamage', value: 25 },
  { stat: 'healingBonus', value: 10 },
  { stat: 'speed', value: 12 },
  { stat: 'effectHit', value: null }
];
const substatBonus = V.bonusForCharacter(substatSave, 'c1');
assert.strictEqual(substatBonus.critRate, 0.05);
assert.strictEqual(substatBonus.critDamage, 0.25);
assert.strictEqual(substatBonus.healingBonus, 0.10);
assert.strictEqual(substatBonus.speed, 0.12, 'speed substats are exposed as a ratio');
assert.strictEqual(substatBonus.effectHit, 0, 'null effect stats remain inert');

// Character ownership, item existence, slot validity and V2 readiness.
assert.strictEqual(V.equip(s, 'not-owned', 'ringA').err, 'character-not-owned');
assert.strictEqual(V.equip(s, 'c1', 'missing').err, 'item-not-owned');
const notV2 = { owned: { c1: {} } };
assert.strictEqual(V.equip(notV2, 'c1', 'ringA').err, 'v2-save-not-ready');
// Item comparison reports effective main stats after enhancement, while substats stay unchanged.
const enhancedCompareSave = fixture();
enhancedCompareSave.gear.items.ringA.enhancementLevel = 5;
const enhancedCompare = V.compareItems(enhancedCompareSave, 'ringA', 'ringB');
assert.strictEqual(enhancedCompare.a.enhancementLevel, 5);
assert.strictEqual(enhancedCompare.a.stats.atk, 10, 'main stat receives +100% at +5');
assert.strictEqual(enhancedCompare.a.stats.critRate, undefined, 'null substats remain non-numeric');
assert.strictEqual(enhancedCompare.delta.atk, -7, 'delta compares enhanced A against unenhanced B');
assert.strictEqual(enhancedCompare.delta.critRate, 2, 'numeric substats remain unchanged');

// Combat conversion: effect hit improves application chance, resistance reduces it,
// probabilities stay bounded, and energy regeneration scales positive gains only.
assert.strictEqual(V.resolveEffectChance(undefined, 0, 0), 1);
assert.ok(Math.abs(V.resolveEffectChance(0.7, 0.2, 0.1) - 0.8) < 1e-9);
assert.strictEqual(V.resolveEffectChance(0.7, 0.5, 0), 1);
assert.strictEqual(V.resolveEffectChance(0.7, 0, 0.9), 0);
assert.strictEqual(V.resolveEffectChance(0.7, 2, 0), 1, 'effect hit is capped at +100 percentage points');
assert.strictEqual(V.resolveEffectChance(0.7, 0, 2), 0, 'effect resistance is capped at -100 percentage points');
assert.strictEqual(V.scaleEnergyGain(30, 0), 30);
assert.strictEqual(V.scaleEnergyGain(30, 0.25), 37.5);
assert.strictEqual(V.scaleEnergyGain(30, 1), 60);
assert.strictEqual(V.scaleEnergyGain(30, 2), 60, 'energy regeneration is capped at +100%');
assert.strictEqual(V.scaleEnergyGain(-20, 0.5), -20, 'energy costs are not increased by regeneration');
assert.strictEqual(V.scaleEnergyGain(20, -1), 20, 'negative regeneration is ignored');

console.log('inventory operations ok');


// Enhancement consumes one matching spare and grows each valid numeric substat by +0.5pp.
const enhanceSave = {
  eqv: 2, gold: 10000, owned: { c1: {} },
  gear: { version: 2, equipped: { c1: { ring: 'enhA' } }, items: {
    enhA: { id: 'enhA', name: '月光戒', slot: 'ring', rarity: 'R', setId: 'moonflower',
      mainStat: { atk: 5 }, subStats: [{ stat: 'critRate', value: 1.2 }, { stat: 'speed', value: null }],
      enhancementLevel: 0, locked: false },
    enhB: { id: 'enhB', name: '月光戒', slot: 'ring', rarity: 'R', setId: 'moonflower',
      mainStat: { atk: 5 }, subStats: [{ stat: 'critRate', value: 1.2 }], locked: false }
  } }
};
const enhanced = V.enhanceItem(enhanceSave, 'enhA');
assert.strictEqual(enhanced.ok, true);
assert.strictEqual(enhanced.save.gear.items.enhA.enhancementLevel, 1);
assert.strictEqual(enhanced.save.gear.items.enhA.subStats[0].value, 1.7);
assert.strictEqual(enhanced.save.gear.items.enhA.subStats[1].value, null, 'legacy null substats remain inert');
assert.ok(!enhanced.save.gear.items.enhB, 'matching spare is consumed');
assert.strictEqual(enhanceSave.gear.items.enhA.subStats[0].value, 1.2, 'source save remains unchanged');
assert.strictEqual(V.statBonus(enhanced.save.gear, 'c1').critRate, 0.017);


// Full V2 substat map: every generated substat type must reach the authoritative
// combat aggregation exactly once as a ratio (percentage points / 100).
const allSubstatSave = fixture();
// Isolate substat aggregation from the fixture's +5% ATK main stat.
allSubstatSave.gear.items.ringA.mainStat = {};
allSubstatSave.gear.items.ringA.subStats = [
  { stat: 'atkPct', value: 1.1 },
  { stat: 'hpPct', value: 1.2 },
  { stat: 'defPct', value: 1.3 },
  { stat: 'critRate', value: 1.4 },
  { stat: 'critDamage', value: 1.5 },
  { stat: 'speed', value: 1.6 },
  { stat: 'effectHit', value: 1.7 },
  { stat: 'effectResist', value: 1.8 },
  { stat: 'energyRegen', value: 1.9 },
  { stat: 'healingBonus', value: 2.0 },
  { stat: 'critRate', value: 101 },
  { stat: 'speed', value: -1 }
];
const allSubstatBonus = V.statBonus(allSubstatSave.gear, 'c1');
for (const [stat, value] of [
  ['atk', 1.1], ['hp', 1.2], ['def', 1.3], ['critRate', 1.4],
  ['critDamage', 1.5], ['speed', 1.6], ['effectHit', 1.7],
  ['effectResist', 1.8], ['energyRegen', 1.9], ['healingBonus', 2.0]
]) {
  assert.ok(Math.abs(allSubstatBonus[stat] - value / 100) < 1e-12,
    stat + ' substat must be aggregated once as a percentage ratio');
}
assert.ok(Math.abs(allSubstatBonus.critRate - 0.014) < 1e-12, 'out-of-range duplicate values are ignored');
assert.ok(Math.abs(allSubstatBonus.speed - 0.016) < 1e-12, 'negative substat values are ignored');

// Each successful enhancement must grow every valid numeric line, while keeping
// null / malformed legacy lines inert and leaving the input save unchanged.
const allEnhanceSave = {
  eqv: 2, gold: 20000, owned: { c1: {} },
  gear: { version: 2, equipped: { c1: { ring: 'allA' } }, items: {
    allA: { id: 'allA', name: '星砂戒', slot: 'ring', rarity: 'UR', setId: 'moonflower',
      mainStat: { atk: 5 }, subStats: [
        { stat: 'critRate', value: 2.5 }, { stat: 'critDamage', value: 2.6 },
        { stat: 'speed', value: null }, { stat: 'effectHit', value: 'bad' }
      ], enhancementLevel: 0, locked: false },
    allB: { id: 'allB', name: '星砂戒', slot: 'ring', rarity: 'UR', setId: 'moonflower',
      mainStat: { atk: 5 }, subStats: [], locked: false }
  } }
};
const allEnhanced = V.enhanceItem(allEnhanceSave, 'allA');
assert.strictEqual(allEnhanced.ok, true);
assert.strictEqual(allEnhanced.save.gear.items.allA.subStats[0].value, 3.0);
assert.strictEqual(allEnhanced.save.gear.items.allA.subStats[1].value, 3.1);
assert.strictEqual(allEnhanced.save.gear.items.allA.subStats[2].value, null);
assert.strictEqual(allEnhanced.save.gear.items.allA.subStats[3].value, 'bad');
assert.strictEqual(allEnhanceSave.gear.items.allA.subStats[0].value, 2.5);
