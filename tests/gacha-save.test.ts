import assert from "node:assert/strict";
import {
  DEFAULT_GACHA_CONFIG as CFG, applyPull, mulberry32, nextPull, pickUR, pityLeft, rollSummon, summon, urShare,
  type BannerContext, type GachaChar, type OwnedMap, type PityState,
} from "../src/systems/gacha/gacha.ts";
import {
  BACKUP_KEY, LocalSyncAdapter, SAVE_KEY, decideSync, loadSave, makeEnvelope, validateSave, writeSave,
  type SaveDataV1, type StorageLike,
} from "../src/systems/save/saveData.ts";

/* ---------- fixtures ---------- */
const chars: GachaChar[] = [
  ...["u1", "u2", "u3"].map(id => ({ id, rarity: "UR" as const })),
  { id: "lim", rarity: "UR", limited: true },
  ...Array.from({ length: 6 }, (_, i) => ({ id: "s" + i, rarity: "SR" as const })),
  ...Array.from({ length: 8 }, (_, i) => ({ id: "r" + i, rarity: "R" as const })),
];
const std: BannerContext = { allChars: chars, pool: chars.filter(c => !c.limited), urOrder: ["u1", "u2", "u3"], upId: "u1", limited: false };
const lim: BannerContext = { allChars: chars, pool: chars, urOrder: ["u1", "u2", "u3"], upId: "lim", limited: true };
const fresh: PityState = { pity: 0, spark: 0 };

/* ---------- UR share ---------- */
assert.equal(urShare(std, CFG, "u1"), 0.5);
assert.equal(urShare(std, CFG, "u2"), 0.25);
assert.equal(urShare(lim, CFG, "lim"), 0.5);
assert.ok(Math.abs(urShare(lim, CFG, "u2") - 0.5 / 3) < 1e-12);
assert.equal(urShare(std, CFG, "lim"), 0);

/* ---------- pity: 30th pull is a UR, then resets ---------- */
{
  const never = () => 0.999; // always rolls R
  let s = fresh;
  for (let i = 1; i < 30; i++) { const r = nextPull(std, CFG, s, never); assert.ok(r.id.startsWith("r"), "pull " + i); s = r.state; }
  assert.equal(s.pity, 29);
  assert.equal(pityLeft(std, CFG, s), 1);
  const r30 = nextPull(std, CFG, s, never);
  assert.ok(["u1", "u2", "u3"].includes(r30.id));
  assert.equal(r30.state.pity, 0);
}

/* ---------- spark: losing the 50/50 makes the next UR the UP ---------- */
{
  const lose = pickUR(std, CFG, fresh, () => 0.9);       // 0.9 >= upRate → off-banner
  assert.notEqual(lose.id, "u1");
  assert.equal(lose.state.spark, 1);
  const win = pickUR(std, CFG, lose.state, () => 0.9);   // same roll, but spark forces UP
  assert.equal(win.id, "u1");
  assert.equal(win.state.spark, 0);
}

/* ---------- ten-pull guarantees ---------- */
{
  const allR = () => 0.999;
  const owned: OwnedMap = Object.fromEntries(chars.filter(c => c.rarity !== "UR").slice(0, 3).map(c => [c.id, { lv: 1, star: 0, sk: 1, bt: 0 }]));
  const r = rollSummon(10, std, CFG, fresh, owned, allR);
  assert.ok(r.ids.some(id => id.startsWith("s") || id.startsWith("u")), "at least one SR+");
  assert.ok(r.ids.some(id => !owned[id]), "at least one new character");
  // guarantee swaps never overwrite a UR
  const withUR = rollSummon(10, std, CFG, { pity: 29, spark: 0 }, owned, allR);
  assert.ok(withUR.ids.some(id => id.startsWith("u")));
}

/* ---------- duplicates, max star, gems ---------- */
{
  let owned: OwnedMap = {};
  const a = applyPull(owned, "r0", CFG); owned = a.owned; assert.equal(a.result.isNew, true);
  for (let i = 1; i <= 5; i++) { const d = applyPull(owned, "r0", CFG); owned = d.owned; assert.equal(d.result.star, i); }
  const over = applyPull(owned, "r0", CFG);
  assert.equal(over.result.maxed, true); assert.equal(over.gold, 300);
  assert.equal(summon(10, std, CFG, { wallet: { gems: 899, gold: 0 }, pity: fresh, owned: {} }, Math.random), null);
  const paid = summon(10, std, CFG, { wallet: { gems: 900, gold: 0 }, pity: fresh, owned: {} }, mulberry32(7))!;
  assert.equal(paid.wallet.gems, 0); assert.equal(paid.results.length, 10);
}

/* ---------- rates over many pulls (seeded): effective UR rate with 30-pity = 1/E[pulls] = 0.01/(1-0.99^30) ≈ 3.85% ---------- */
{
  const rng = mulberry32(20261220);
  let s = fresh, ur = 0, sr = 0; const N = 200000;
  for (let i = 0; i < N; i++) { const r = nextPull(std, CFG, s, rng); s = r.state; if (r.id.startsWith("u")) ur++; else if (r.id.startsWith("s")) sr++; }
  assert.ok(ur / N > 0.0365 && ur / N < 0.0405, "UR " + ur / N);
  assert.ok(sr / N > 0.22 && sr / N < 0.25, "SR " + sr / N);
}

/* ---------- limited banner never gives the limited UR on the standard banner ---------- */
{
  const rng = mulberry32(5); let s = fresh;
  for (let i = 0; i < 5000; i++) { const r = nextPull(std, CFG, s, rng); s = r.state; assert.notEqual(r.id, "lim"); }
}

/* ---------- save ---------- */
class Mem implements StorageLike {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
}
const good: SaveDataV1 = {
  v: 2, gems: 900, gold: 600, owned: { r0: { lv: 1, star: 0, sk: 1, bt: 0 } }, team: [],
  prog: { puzzle: { cleared: 0, sel: 1, stars: {} }, auto: { cleared: 3, sel: 1, stars: {} }, chain: { cleared: 0, sel: 1, stars: {} }, tap: { cleared: 0, sel: 1, stars: {} } },
  pity: 4, extraFieldKept: { a: 1 },
};
{
  const st = new Mem();
  assert.deepEqual(loadSave(st), { ok: true, save: null });
  assert.deepEqual(writeSave(st, good), []);
  const back = loadSave(st); assert.ok(back.ok && back.save && (back.save as SaveDataV1).extraFieldKept);
  assert.deepEqual(writeSave(st, { ...good, gems: -1 }), ["gems"]);
  assert.equal(JSON.parse(st.getItem(SAVE_KEY)!).gems, 900, "a broken save is never written");

  st.setItem(SAVE_KEY, "{oops");
  const bad = loadSave(st); assert.equal(bad.ok, false); assert.ok(!bad.ok && bad.backedUp);
  assert.equal(st.getItem(BACKUP_KEY), "{oops");
  st.setItem(SAVE_KEY, "[]"); const bad2 = loadSave(st);
  assert.ok(!bad2.ok && !bad2.backedUp, "existing backup is not overwritten");

  st.setItem(SAVE_KEY, JSON.stringify({ ...good, v: 99 }));
  const newer = loadSave(st); assert.ok(!newer.ok && newer.err === "version-too-new");
  assert.deepEqual(validateSave({ ...good, owned: { x: { lv: 0, star: 0 } } }), ["owned:x"]);
}

/* ---------- sync decision + local adapter ---------- */
{
  const a = makeEnvelope(good, "phone", new Date("2026-12-20T10:00:00Z"));
  const b = makeEnvelope({ ...good, gems: 1 }, "pc", new Date("2026-12-20T11:00:00Z"));
  assert.equal(decideSync(null, null, null), "in-sync");
  assert.equal(decideSync(a, null, null), "keep-local");
  assert.equal(decideSync(null, b, null), "take-remote");
  assert.equal(decideSync(a, a, null), "in-sync");
  assert.equal(decideSync(a, b, "2026-12-20T10:30:00Z"), "take-remote");   // local unchanged since last sync
  assert.equal(decideSync(a, b, "2026-12-20T09:00:00Z"), "conflict");      // both changed, different devices
  assert.equal(decideSync(b, a, null), "keep-local");
  const st = new Mem(), sync = new LocalSyncAdapter(st);
  await sync.push(a);
  assert.deepEqual(await sync.pull(), a);
  await assert.rejects(sync.push(makeEnvelope({ ...good, gold: -5 }, "x")), /sync-refused-invalid-save/);
}

console.log("gacha-save: all assertions passed");
