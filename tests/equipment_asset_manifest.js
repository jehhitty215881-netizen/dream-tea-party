const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const manifest = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../assets/equipment/equipment-sets.manifest.json'), 'utf8'
));
const expectedSets = ['moonflower', 'ember', 'starmetal', 'rose', 'butterfly', 'whiteTea'];
const expectedSlots = ['head', 'necklace', 'clothing', 'ring', 'earrings', 'relic'];

assert.equal(manifest.schemaVersion, 1);
assert.equal(manifest.sourceGrid.rows, 6);
assert.equal(manifest.sourceGrid.columns, 6);
assert.deepEqual(manifest.sets.map(set => set.id), expectedSets);
assert.deepEqual(manifest.slotOrder.map(slot => slot.id), expectedSlots);
assert.equal(manifest.sets.length * manifest.slotOrder.length, 36);

for (const [row, set] of manifest.sets.entries()) {
  assert.equal(set.row, row + 1, set.id + ' row order');
  assert.deepEqual(Object.keys(set.assets), expectedSlots, set.id + ' slot mapping');
  for (const slot of expectedSlots) {
    const asset = set.assets[slot];
    assert.equal(asset.status, 'ready', set.id + ' ' + slot + ' art is in the repository');
    assert.equal(asset.path, `assets/equipment/sets/${set.id}/${set.id}-${slot}.webp`);
    assert.ok(fs.existsSync(path.join(__dirname, '..', asset.path)), asset.path + ' exists');
  }
}
console.log('six-set equipment art manifest ok (36 mapped assets)');
