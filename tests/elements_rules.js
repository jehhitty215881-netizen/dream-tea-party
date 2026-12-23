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
// 2026-12-21 角色元素:每個角色都有元素和天賦,六種元素都有角色
const ids = Object.keys(E.CHAR_EL);
ok(ids.length === 45 && ids.every(id => E.TRAIT[id]) && ['fire', 'water', 'thunder', 'wind', 'ice', 'grass'].every(el => ids.some(id => E.CHAR_EL[id] === el)), 'every character has an element and a talent');
ok(E.charEl('mermaid') === 'water' && E.charEl('petalboy') === 'grass' && E.charEl('nope') === null, 'character element lookup');
const tr = E.teamReactions(['crimson', 'mermaid', 'petalboy', 'clockgoth']);
ok(['steam', 'melt', 'freeze', 'blaze', 'bloom'].every(r => tr.rx.includes(r)) && !tr.rx.includes('blast'), 'team reactions');
const base = E.reactPower({ id: 'crimson' }, [], 'ice', 'fire', 'melt'), other = E.reactPower({ id: 'crimson' }, [], 'thunder', 'fire', 'blast');
ok(Math.abs(base - 1.4) < 1e-9 && other === 1, 'talent boosts only its reactions');
ok(E.traitText('steam').eff.includes('護盾') && E.traitText('mermaid').eff.includes('回復'), 'talent text');
ok(['fire', 'water', 'thunder', 'wind', 'ice', 'grass'].every(el => E.EL_PASSIVE[el] && E.EL_PASSIVE[el].text[0]), 'every element has a passive');
ok(E.tutorialHTML('fire').includes('eltutclose'), 'tutorial renders');
console.log('elements rules ok:', n, 'checks');
