// node tests/equipment_v2_rollback.js — migration rollback restores legacy data and can never pay the refund twice
const V = require('../equipment-v2-draft.js'); const assert = require('assert');
const items = { spoon: { name: 'x', slot: 'w', rar: 'R', stat: { atk: 3 } }, r_rose: { name: 'r', slot: 'rune', rar: 'R', stat: { atk: 2 } } };
const ENH = { max: 5, gold: { R: 2000 } };
const mk = () => ({ gold: 10, inv: { spoon: 1, r_rose: 2 }, eqLv: { spoon: 2 }, owned: { a: { lv: 5, eq: { w: 'spoon', r1: 'r_rose' } }, b: { lv: 1 } } });
const J = x => JSON.stringify(x);

// 1) commit → rollback restores the legacy save exactly (gold, inv, eqLv, eq) and removes V2 markers
let s = mk(); const orig = J(s);
assert(V.commit(s, items, ENH).ok); assert.strictEqual(s.gold, 6010); assert.strictEqual(s.eqRefundPaid, 6000);
const rb = V.rollback(s); assert(rb.ok, J(rb));
assert.strictEqual(rb.clawedBack, 6000); assert.strictEqual(rb.unrecoveredRefund, 0); assert.strictEqual(rb.lostNewItems, 0);
assert.strictEqual(s.gold, 10); assert.deepStrictEqual(s.eqLv, { spoon: 2 }); assert.deepStrictEqual(s.inv, { spoon: 1, r_rose: 2 });
assert.deepStrictEqual(s.owned.a.eq, { w: 'spoon', r1: 'r_rose' }); assert(!('eq' in s.owned.b));
assert(!('gear' in s) && !('eqv' in s) && !('eqRefund' in s)); assert.strictEqual(s.eqRefundPaid, 0);
assert.strictEqual(V.rollback(s).err, 'no-backup', 'second rollback is refused');

// 2) rollback + re-migrate many times: the refund is still paid exactly once in total
for (let i = 0; i < 4; i++) { assert(V.commit(s, items, ENH).ok); assert.strictEqual(s.gold, 6010, 'round ' + i); assert(V.rollback(s).ok); assert.strictEqual(s.gold, 10); }
assert(V.commit(s, items, ENH).ok); assert.strictEqual(s.gold, 6010);

// 3) gold spent after migration: claw back what exists; re-migration pays only the unrecovered difference
s = mk(); assert(V.commit(s, items, ENH).ok); s.gold = 100;
const rb3 = V.rollback(s); assert(rb3.ok); assert.strictEqual(rb3.clawedBack, 100); assert.strictEqual(rb3.unrecoveredRefund, 5900);
assert.strictEqual(s.gold, 0); assert.strictEqual(s.eqRefundPaid, 5900);
assert(V.commit(s, items, ENH).ok); assert.strictEqual(s.gold, 100, 'only the clawed-back part is paid again');
assert.strictEqual(s.eqRefundPaid, 6000);
// lifetime check: original 10 gold + at most one refund (6000); nothing was minted by the cycle
assert(s.gold + 5900 <= 10 + 6000);

// 4) gear obtained after migration is not silently destroyed
s = mk(); assert(V.commit(s, items, ENH).ok);
s.gear.items.newdrop = { id: 'newdrop', slot: 'head', rarity: 'SSR', setId: 'rose', mainStat: { hp: 7 }, subStats: [], source: 'drop' };
const before4 = J(s); const rb4 = V.rollback(s); assert.strictEqual(rb4.err, 'would-lose-new-items'); assert.strictEqual(rb4.count, 1);
assert.strictEqual(J(s), before4, 'refusal leaves the save untouched');
const rb4f = V.rollback(s, { force: true }); assert(rb4f.ok); assert.strictEqual(rb4f.lostNewItems, 1);

// 5) failures never mutate the save
s = mk(); assert(V.commit(s, items, ENH).ok); delete s.gear.migration.backup.eqLv; const before5 = J(s);
assert.strictEqual(V.rollback(s).err, 'backup-corrupt'); assert.strictEqual(J(s), before5);
assert.strictEqual(V.rollback(mk()).err, 'no-backup'); assert.strictEqual(V.rollback(null).err, 'invalid-save');
s = mk(); assert(V.commit(s, items, ENH).ok); s.gold = -5; const before5b = J(s);
assert.strictEqual(V.rollback(s).err, 'invalid-gold-balance'); assert.strictEqual(J(s), before5b);

// 6) export / import round trip (JSON) keeps rollback and the payout ledger working
s = mk(); assert(V.commit(s, items, ENH).ok);
const imported = JSON.parse(J(s)); assert(V.rollback(imported).ok); assert.strictEqual(imported.gold, 10);
assert.strictEqual(imported.eqRefundPaid, 0);
console.log('equipment v2 rollback ok');
