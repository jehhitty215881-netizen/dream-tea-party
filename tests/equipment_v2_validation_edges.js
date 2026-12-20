const assert = require('node:assert/strict');
const V = require('../equipment-v2-draft.js');

const makeSave = () => ({
  eqv: 2,
  owned: { c1: {}, c2: {} },
  gold: 10000,
  leaf: 10,
  gear: {
    version: 2,
    items: {
      ringA: { id: 'ringA', slot: 'ring', rarity: 'UR', setId: 'moonflower', mainStat: { atk: 5 }, subStats: [], locked: false },
      ringB: { id: 'ringB', slot: 'ring', rarity: 'SR', setId: 'moonflower', mainStat: { atk: 3 }, subStats: [], locked: false },
      helm: { id: 'helm', slot: 'head', rarity: 'R', setId: 'rose', mainStat: { hp: 4 }, subStats: [], locked: false }
    },
    equipped: { c1: { ring: 'ringA' } }
  }
});

{
  const save = makeSave();
  assert.deepEqual(V.validateOwnership(save), { ok: true, errors: [] });
}

{
  const save = makeSave();
  save.gear.items.ringA.id = 'different-uid';
  const before = JSON.stringify(save);
  const audit = V.validateOwnership(save);
  assert.equal(audit.ok, false);
  assert.ok(audit.errors.includes('equipped-item-id-mismatch:c1:ring:ringA'));
  assert.equal(V.equip(save, 'c2', 'ringB').err, 'equipment-ownership-corrupt');
  assert.equal(V.unequip(save, 'c1', 'ring').err, 'equipment-ownership-corrupt');
  assert.equal(V.setLocked(save, 'ringB', true).err, 'equipment-ownership-corrupt');
  assert.equal(V.salvageMany(save, {}).err, 'equipment-ownership-corrupt');
  assert.equal(V.trimInventory(save, 1).err, 'equipment-ownership-corrupt');
  assert.equal(JSON.stringify(save), before, 'all rejected operations must leave the input save untouched');
}

{
  const save = makeSave();
  save.gear.items.free = { id: 'not-free', slot: 'head', rarity: 'R', setId: null, mainStat: {}, subStats: [], locked: false };
  const before = JSON.stringify(save);
  assert.equal(V.equip(save, 'c2', 'free').err, 'item-identity-mismatch');
  assert.equal(V.setLocked(save, 'free', true).err, 'item-identity-mismatch');
  assert.equal(JSON.stringify(save), before);
}

{
  const save = makeSave();
  save.gear.equipped.c1.ring = 42;
  const audit = V.validateOwnership(save);
  assert.equal(audit.ok, false);
  assert.ok(audit.errors.includes('invalid-equipped-uid:c1:ring'));
  assert.equal(V.equip(save, 'c2', 'ringB').err, 'equipment-ownership-corrupt');
}

{
  const save = makeSave();
  save.gear.equipped.c1 = [];
  const audit = V.validateOwnership(save);
  assert.equal(audit.ok, false);
  assert.ok(audit.errors.includes('invalid-equipped-slot-map:c1'));
}

{
  const save = makeSave();
  save.gear.items = [];
  assert.equal(V.validateOwnership(save).ok, false);
  assert.equal(V.equip(save, 'c2', 'ringB').err, 'v2-save-not-ready');
}

console.log('equipment ownership audit edge cases ok');
