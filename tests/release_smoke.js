'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const css = read('dream-tea-party.css');
const equipmentUi = read('equipment-v2-ui.js');
const manifest = JSON.parse(read('manifest.webmanifest'));

function assetPath(reference) {
  const withoutQuery = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
  return path.resolve(root, withoutQuery.replace(/^\.\//, ''));
}
function key(reference) {
  return reference.replace(/^\.\//, '');
}
function assertLocalAsset(reference, source) {
  assert.ok(!/^https?:\/\//i.test(reference), `expected local asset in ${source}: ${reference}`);
  const resolved = assetPath(reference);
  assert.ok(resolved === root || resolved.startsWith(root + path.sep), `asset escaped repository: ${reference}`);
  assert.ok(fs.existsSync(resolved), `missing local asset referenced by ${source}: ${reference}`);
}

// Public identity should no longer present the game as a demo build.
const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] || '';
assert.equal(title, '夢境茶會 Dream Tea Party', 'HTML title must use the public product name');
assert.ok(!/試玩版|\bDemo\b/i.test(html), 'demo wording remains in page source');
assert.match(html, /<meta name="description"/i, 'SEO description is missing');
assert.match(html, /<link rel="canonical"/i, 'canonical URL is missing');
assert.match(html, /property="og:image"/i, 'Open Graph image is missing');

// All local script and stylesheet references in index.html must exist.
const scriptRefs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
const styleRefs = [...html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
assert.ok(scriptRefs.length >= 1, 'no external runtime scripts found');
for (const ref of [...scriptRefs, ...styleRefs]) assertLocalAsset(ref, 'index.html');

// Manifest essentials and all declared icons must resolve.
assert.equal(manifest.name, '夢境茶會 Dream Tea Party');
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.start_url && manifest.scope, 'PWA start_url / scope missing');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'PWA icons missing');
for (const icon of manifest.icons) assertLocalAsset(icon.src, 'manifest.webmanifest');

// The service worker must precache every entry-point dependency before activation.
const cacheName = sw.match(/const CACHE = ['"]([^'"]+)['"]/i)?.[1] || '';
const cssVersion = html.match(/dream-tea-party\.css\?v=([^&"']+)/i)?.[1] || '';
assert.ok(cacheName.startsWith('dtp-') && cssVersion, 'service-worker cache version or stylesheet version is missing');
assert.ok(cacheName.includes(cssVersion), 'service-worker cache version must match the current stylesheet version');
const coreMatch = sw.match(/const CORE = \[([\s\S]*?)\];/);
assert.ok(coreMatch, 'service-worker CORE list is missing');
const core = [...coreMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]);
assert.ok(core.includes('./index.html') && core.includes('./'), 'app shell document is not precached');
for (const ref of [...scriptRefs, ...styleRefs, './manifest.webmanifest', ...manifest.icons.map(icon => './' + icon.src)]) {
  assert.ok(core.some(item => key(item) === key(ref)), `app-shell dependency is not precached: ${ref}`);
}
for (const ref of core) assertLocalAsset(ref, 'sw.js CORE');

const htmlCss = styleRefs[0];
assert.ok(core.includes(htmlCss), 'cached CSS URL/version must exactly match index.html');
assert.match(sw, /if \(!res\.ok\) throw new Error\('precache/, 'service worker install must fail when a required asset cannot be cached');
assert.match(sw, /waitUntil\(precache\(\)\.then\(\(\) => self\.skipWaiting/, 'service worker must finish the precache before activating');
assert.match(sw, /isPinned\(u\)\)/, 'versioned pictures must be served from the cache first');

assert.ok(scriptRefs.some(ref => ref.startsWith('./feedback-effects.js?')), 'feedback-effects module is not loaded externally');
assert.ok(scriptRefs.some(ref => ref.startsWith('./renderer-stage.js?')), 'renderer stage module is not loaded externally');
assert.ok(html.includes('<div id="pixi-stage" aria-hidden="true"><canvas id="pixi-canvas"></canvas></div>'), 'hybrid renderer canvas host is missing');
assert.ok(html.indexOf('id="pixi-stage"') < html.indexOf('id="screens"'), 'renderer stage must be mounted before the existing screen DOM');
assert.ok(core.some(item => item.startsWith('./renderer-stage.js?')), 'renderer stage module is not precached');

console.log(`release smoke ok: ${scriptRefs.length} scripts, ${styleRefs.length} stylesheet, ${core.length} precache entries, ${manifest.icons.length} icons`);

assert.ok(html.includes('class="home-showcase"'), 'gothic home showcase markup is missing');
assert.ok(html.includes('class="home-stage-panel"'), 'home stage panel is missing');
assert.ok(html.includes('data-act="stage"'), 'home stage navigation actions are missing');
for (const asset of [
  './assets/dtp-lace-curtain.svg',
  './assets/dtp-moon-header.svg',
  './assets/dtp-court-frame.svg',
  './assets/dtp-button-frame.svg',
  './assets/dtp-content-frame.svg',
  './assets/dtp-nav-ornament.svg'
]) {
  assertLocalAsset(asset, 'gothic home screen');
  assert.ok(core.includes(asset), `gothic home asset is not precached: ${asset}`);
}

assertLocalAsset('./img/ui/gothic-castle-bg.svg', 'gothic home background');
assertLocalAsset('./img/ui/dream-garden-bg.svg', 'gothic garden background');
assert.ok(core.includes('./img/ui/gothic-castle-bg.svg'), 'gothic castle background is not precached');
assert.ok(core.includes('./img/ui/dream-garden-bg.svg'), 'dream garden background is not precached');

assert.ok(equipmentUi.includes('eqv2-effect-panel'), 'equipment effect summary panel is missing');
assert.ok(equipmentUi.includes('V.statBonus(gear, selected)'), 'equipment effect summary must use validated stat aggregation');
assert.ok(css.includes('#s-gear .eqv2-effect-grid'), 'gothic equipment effect styles are missing');
assert.ok(css.includes('#s-gear .eqv2-character-stage'), 'gothic equipment character stage styles are missing');
