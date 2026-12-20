import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve('engine-lab/assets/ui/equipment-inventory');
const atlasJsonPath = resolve(output, 'equipment-ui-atlas.json');
assert.ok(existsSync(atlasJsonPath), 'Built equipment Atlas JSON is missing');
const atlas = JSON.parse(readFileSync(atlasJsonPath, 'utf8'));
const atlasImage = atlas.meta?.image;
assert.ok(atlasImage, 'Atlas metadata does not declare its image');
assert.ok(existsSync(resolve(output, atlasImage)), `Built Atlas image is missing: ${atlasImage}`);

const pngDir = resolve(output, 'png');
assert.ok(existsSync(pngDir), 'Built PNG master directory is missing');
const pngFiles = readdirSync(pngDir).filter((file) => file.endsWith('.png'));
assert.equal(pngFiles.length, 42, `Expected 42 transparent PNG masters, found ${pngFiles.length}`);

const frames = atlas.frames ?? {};
assert.equal(Object.keys(frames).length, 42, 'Atlas JSON must contain 42 frames');
for (const slot of ['head', 'necklace', 'clothing', 'ring', 'earrings', 'relic']) {
  assert.ok(frames[`slot-${slot}`], `Missing canonical slot frame: ${slot}`);
}
for (const button of ['enhance', 'equip-all', 'unequip-all', 'manage']) {
  for (const state of ['normal', 'hover', 'active', 'disabled']) {
    assert.ok(frames[`${button}--${state}`], `Missing button frame: ${button}--${state}`);
  }
}
for (const file of pngFiles) {
  assert.ok(existsSync(resolve(pngDir, file)), `Missing PNG master: ${file}`);
}

console.log(`PASS equipment UI build assets: ${pngFiles.length} PNG masters, ${Object.keys(frames).length} Atlas frames, WebP=${atlasImage}`);
