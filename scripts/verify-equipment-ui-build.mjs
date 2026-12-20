import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve('engine-lab/assets/ui/equipment-inventory');
const source = resolve('assets/ui/equipment-inventory');
const manifestPath = resolve(output, 'atlas-manifest.json');
const atlasJsonPath = resolve(output, 'equipment-ui-atlas.json');
assert.ok(existsSync(manifestPath), 'Built equipment manifest is missing');
assert.ok(existsSync(atlasJsonPath), 'Built equipment Atlas JSON is missing');

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const atlas = JSON.parse(readFileSync(atlasJsonPath, 'utf8'));
const atlasImage = atlas.meta?.image;
assert.equal(atlasImage, manifest.atlas.image, 'Manifest and Atlas image names differ');
assert.ok(existsSync(resolve(output, atlasImage)), `Built Atlas image is missing: ${atlasImage}`);
assert.equal(atlas.meta?.size?.w, manifest.atlas.size[0], 'Atlas width mismatch');
assert.equal(atlas.meta?.size?.h, manifest.atlas.size[1], 'Atlas height mismatch');

const pngDir = resolve(output, 'png');
assert.ok(existsSync(pngDir), 'Built PNG master directory is missing');
const pngFiles = readdirSync(pngDir).filter((file) => file.endsWith('.png')).sort();
const expectedFiles = [
  ...manifest.slotIcons.map((item) => item.source),
  ...manifest.nineSlice.map((item) => item.file),
  ...manifest.buttons.map((item) => item.file),
  ...manifest.elements.map((item) => item.file),
  ...manifest.stars.files,
  ...manifest.overlays.map((item) => item.file),
].map((file) => file.split('/').at(-1)).sort();
assert.deepEqual(pngFiles, expectedFiles, 'Manifest PNG paths do not exactly match generated PNG masters');
assert.equal(pngFiles.length, 42, `Expected 42 transparent PNG masters, found ${pngFiles.length}`);

const frames = atlas.frames ?? {};
const expectedKeys = [
  ...manifest.slotIcons.map((item) => item.key),
  ...manifest.nineSlice.map((item) => item.key),
  ...manifest.buttons.map((item) => item.key),
  ...manifest.elements.map((item) => item.key),
  ...manifest.stars.files.map((_, index) => `rarity-star-${index + 1}`),
  ...manifest.overlays.map((item) => item.key),
].sort();
assert.deepEqual(Object.keys(frames).sort(), expectedKeys, 'Manifest sprite keys and Atlas JSON frames differ');
assert.equal(expectedKeys.length, manifest.atlas.spriteCount, 'Manifest spriteCount is incorrect');

for (const file of pngFiles) {
  const path = resolve(pngDir, file);
  assert.ok(existsSync(path), `Missing PNG master: ${file}`);
  const bytes = readFileSync(path);
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', `Invalid PNG signature: ${file}`);
  assert.equal(bytes[25], 6, `PNG must use RGBA color type with alpha: ${file}`);
  assert.ok(statSync(path).size > 100, `PNG unexpectedly small: ${file}`);
}
for (const item of manifest.nineSlice) {
  const { w: width, h: height } = frames[item.key].sourceSize;
  const inset = item.insets;
  assert.ok(inset.left + inset.right < width, `Invalid horizontal 9-slice insets: ${item.key}`);
  assert.ok(inset.top + inset.bottom < height, `Invalid vertical 9-slice insets: ${item.key}`);
}
for (const [key, frame] of Object.entries(frames)) {
  const { x, y, w, h } = frame.frame;
  assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= atlas.meta.size.w && y + h <= atlas.meta.size.h,
    `Atlas frame out of bounds: ${key}`);
}

console.log(`PASS equipment UI assets: ${pngFiles.length} RGBA PNG masters, ${Object.keys(frames).length} Atlas frames, 9-slice and manifest paths verified, WebP=${atlasImage}`);
