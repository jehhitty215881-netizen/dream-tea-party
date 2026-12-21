/* 元素反應規則(elements.js 的純函式) */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const win = {}; vm.runInNewContext(fs.readFileSync(__dirname + '/../elements.js', 'utf8'), { window: win, console });
const E = win.DC.Elem; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(E.react('fire', 'water') === 'steam' && E.react('water', 'fire') === 'steam', 'steam both ways');
ok(E.react('ice', 'fire') === 'melt', 'melt');
ok(E.react('thunder', 'fire') === 'blast', 'blast');
ok(E.react('water', 'ice') === 'freeze', 'freeze');
ok(E.react('thunder', 'water') === 'shock', 'shock');
ok(E.react('grass', 'fire') === 'blaze' && E.react('grass', 'water') === 'bloom', 'grass reactions');
ok(['fire', 'water', 'thunder', 'ice'].every(x => E.react(x, 'wind') === 'swirl' && E.react('wind', x) === 'swirl'), 'swirl');
ok(E.react('grass', 'wind') === null && E.react('fire', 'fire') === null && E.react(null, 'fire') === null, 'no reaction');
ok(E.shieldMul('fire', 'water') === 2 && E.shieldMul('fire', 'fire') === 0.25 && E.shieldMul('fire', 'wind') === 1.5 && E.shieldMul('grass', 'ice') === 0.6, 'shield multipliers');
ok(E.skinEl('dragon-boss') === 'fire' && E.skinEl('beast-ice') === 'ice' && E.skinEl('fairy-normal') === 'water', 'monster elements');
ok(E.ORB_EL.length === 6 && E.ORB_EL[5] === 'grass', 'orb → element');
const st = E.dressStage({ waves: [[{ skin: 'plant-normal' }], [{ skin: 'plant-boss', boss: true }, { skin: 'plant-elite' }]] });
ok(st.waves[1][0].eshield && st.waves[1][0].eshield.pct === 0.25 && st.waves[1][1].eshield.pct === 0.15 && !st.waves[0][0].eshield, 'boss / elite element shields');
console.log('elements rules ok:', n, 'checks');
