/**
 * Pure TypeScript mirror of the live summon logic in index.html (DC.Game.nextPull / pickUR / summon / applyPull).
 * No DOM, no Pixi, no localStorage: state goes in, new state comes out, randomness is injected.
 *
 * Rules (must stay identical to the live game; tests/gacha-parity.py checks this against the browser build):
 * - Rarity roll by CFG.rar rates over rarities that have at least one eligible character.
 * - UR pity: the pull on which (pity + 1) >= urPity is a guaranteed UR. Any UR resets pity to 0.
 * - UR pick: UP character with probability upRate, otherwise an even split of the other regular URs.
 * - Spark (大保底): if the previous UR was not the UP, the next UR is the UP. Kept across banner periods.
 * - Standard and limited banners keep separate pity / spark counters.
 * - Ten-pull: at least one SR-or-better (slot n-2), and at least one new non-UR character if any remain (last non-UR,
 *   non-SR-guarantee slot). Guarantee swaps never overwrite a UR.
 * - Duplicates raise star by 1 up to maxStar, then convert to dupGold.
 */

export type Rarity = "UR" | "SR" | "R";
export const RARITIES: readonly Rarity[] = ["UR", "SR", "R"];

export interface GachaChar {
  id: string;
  rarity: Rarity;
  /** Limited characters are only in the limited banner, and only during their window. */
  limited?: boolean;
}

export interface GachaConfig {
  rates: Record<Rarity, number>;
  urPity: number;
  upRate: number;
  spark: boolean;
  summonCost: number;
  summon10Cost: number;
  maxStar: number;
  dupGold: number;
}

/** Live values (DC.CFG on 2026-12-20). */
export const DEFAULT_GACHA_CONFIG: GachaConfig = {
  rates: { UR: 0.01, SR: 0.24, R: 0.75 },
  urPity: 30,
  upRate: 0.5,
  spark: true,
  summonCost: 100,
  summon10Cost: 900,
  maxStar: 5,
  dupGold: 300,
};

export interface BannerContext {
  /** Every character in the game (used by the new-character guarantee). */
  allChars: readonly GachaChar[];
  /** Characters that can drop on this banner right now. */
  pool: readonly GachaChar[];
  /** Regular (non-limited) UR rotation; the UP is one of these, or the limited UR. */
  urOrder: readonly string[];
  /** Current UP id, or null when there is no UP. */
  upId: string | null;
  /** All UP ids when several limited URs overlap (2026-12-21); they split upRate evenly. Defaults to [upId]. */
  upIds?: readonly string[];
  /** True on the limited banner while a limited UR is live. */
  limited: boolean;
}

export interface PityState {
  /** Pulls since the last UR. */
  pity: number;
  /** 1 = the last UR was not the UP, so the next UR is the UP. */
  spark: 0 | 1;
}

export interface OwnedChar { lv: number; star: number; sk: number; bt: number }
export type OwnedMap = Record<string, OwnedChar>;

export type Rng = () => number;

export interface PullResult { id: string; isNew: boolean; star: number; maxed?: boolean; gold?: number }

const pickFrom = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;

export function poolOf(ctx: BannerContext, rarity: Rarity): GachaChar[] {
  return ctx.pool.filter(c => c.rarity === rarity);
}

export function rarityOf(ctx: BannerContext, id: string): Rarity | undefined {
  return ctx.allChars.find(c => c.id === id)?.rarity;
}

/** Share of a UR result each UR character gets (UP = upRate, the rest split evenly). */
export function urShare(ctx: BannerContext, cfg: GachaConfig, id: string): number {
  const ord = ctx.urOrder, up = ctx.upId, ups = upsOf(ctx);
  if (ctx.limited && up) return ups.includes(id) ? cfg.upRate / ups.length : ord.includes(id) ? (1 - cfg.upRate) / ord.length : 0;
  if (!ord.includes(id)) return 0;
  if (!up || ord.length < 2) return 1 / ord.length;
  return id === up ? cfg.upRate : (1 - cfg.upRate) / (ord.length - 1);
}

const upsOf = (ctx: BannerContext): readonly string[] => (ctx.upIds && ctx.upIds.length ? ctx.upIds : ctx.upId ? [ctx.upId] : []);

export function pickUR(ctx: BannerContext, cfg: GachaConfig, state: PityState, rng: Rng): { id: string | null; state: PityState } {
  const ord = ctx.urOrder, up = ctx.upId;
  if (!ord.length) return { id: null, state };
  if (!up || (ord.length < 2 && !ctx.limited)) return { id: pickFrom(ord, rng), state };
  const ups = ctx.limited ? upsOf(ctx) : [up], one = () => (ups.length === 1 ? ups[0]! : pickFrom(ups, rng));   // overlapping limited UPs split evenly
  let id: string;
  if (cfg.spark && state.spark) id = one();
  else if (rng() < cfg.upRate) id = one();
  else id = pickFrom(ord.filter(x => !ups.includes(x)), rng);
  const next: PityState = cfg.spark ? { ...state, spark: ups.includes(id) ? 0 : 1 } : state;
  return { id, state: next };
}

export function rollOne(ctx: BannerContext, cfg: GachaConfig, state: PityState, rng: Rng): { id: string; state: PityState } {
  const rs = RARITIES.filter(r => poolOf(ctx, r).length);
  if (!rs.length) return { id: ctx.allChars[0]!.id, state };
  let x = rng() * rs.reduce((a, r) => a + cfg.rates[r], 0);
  let pick = rs[rs.length - 1]!;
  for (const r of rs) { x -= cfg.rates[r]; if (x < 0) { pick = r; break; } }
  if (pick === "UR") {
    const ur = pickUR(ctx, cfg, state, rng);
    return { id: ur.id ?? ctx.allChars[0]!.id, state: ur.state };
  }
  return { id: pickFrom(poolOf(ctx, pick), rng).id, state };
}

export function pityLeft(ctx: BannerContext, cfg: GachaConfig, state: PityState): number | null {
  const P = cfg.urPity | 0;
  return P > 0 && poolOf(ctx, "UR").length ? Math.max(1, P - (state.pity | 0)) : null;
}

export function nextPull(ctx: BannerContext, cfg: GachaConfig, state: PityState, rng: Rng): { id: string; state: PityState } {
  const P = cfg.urPity | 0;
  let r: { id: string; state: PityState };
  if (P > 0 && poolOf(ctx, "UR").length && (state.pity | 0) + 1 >= P) {
    const ur = pickUR(ctx, cfg, state, rng);
    r = { id: ur.id ?? ctx.allChars[0]!.id, state: ur.state };
  } else r = rollOne(ctx, cfg, state, rng);
  const pity = rarityOf(ctx, r.id) === "UR" ? 0 : (r.state.pity | 0) + 1;
  return { id: r.id, state: { ...r.state, pity } };
}

export function costOf(n: number, cfg: GachaConfig): number {
  return n === 10 ? cfg.summon10Cost : cfg.summonCost * n;
}

/** Rolls n pulls including the ten-pull guarantees. Does not touch gems or owned; see applyPull. */
export function rollSummon(
  n: number, ctx: BannerContext, cfg: GachaConfig, state: PityState, owned: Readonly<OwnedMap>, rng: Rng,
): { ids: string[]; state: PityState } {
  const ids: string[] = [];
  let s = state;
  for (let i = 0; i < n; i++) { const r = nextPull(ctx, cfg, s, rng); ids.push(r.id); s = r.state; }
  const isUR = (id: string) => rarityOf(ctx, id) === "UR";
  if (n >= 10) {
    const sr = poolOf(ctx, "SR").map(c => c.id);
    let srSlot = -1;
    if (sr.length && !ids.some(id => sr.includes(id) || isUR(id))) { srSlot = n - 2; ids[srSlot] = pickFrom(sr, rng); }
    const un = ctx.allChars.filter(c => !owned[c.id] && c.rarity !== "UR").map(c => c.id);
    const allUn = ctx.allChars.filter(c => !owned[c.id]).map(c => c.id);
    if (un.length && !ids.some(id => allUn.includes(id))) {
      let k = n - 1;
      while (k >= 0 && (isUR(ids[k]!) || k === srSlot)) k--;
      if (k >= 0) ids[k] = pickFrom(un, rng);
    }
  }
  return { ids, state: s };
}

/** Applies one result to the owned map (immutably). */
export function applyPull(owned: Readonly<OwnedMap>, id: string, cfg: GachaConfig): { owned: OwnedMap; result: PullResult; gold: number } {
  const next: OwnedMap = { ...owned };
  const o = owned[id];
  if (!o) { next[id] = { lv: 1, star: 0, sk: 1, bt: 0 }; return { owned: next, result: { id, isNew: true, star: 0 }, gold: 0 }; }
  if (o.star >= cfg.maxStar) return { owned: next, result: { id, isNew: false, maxed: true, star: o.star, gold: cfg.dupGold }, gold: cfg.dupGold };
  next[id] = { ...o, star: o.star + 1 };
  return { owned: next, result: { id, isNew: false, star: o.star + 1 }, gold: 0 };
}

export interface SummonWallet { gems: number; gold: number }

/** Full paid summon: checks gems, rolls, applies. Returns null when gems are short (nothing changes). */
export function summon(
  n: number, ctx: BannerContext, cfg: GachaConfig,
  input: { wallet: SummonWallet; pity: PityState; owned: Readonly<OwnedMap> }, rng: Rng,
): { wallet: SummonWallet; pity: PityState; owned: OwnedMap; results: PullResult[] } | null {
  const cost = costOf(n, cfg);
  if (input.wallet.gems < cost) return null;
  const rolled = rollSummon(n, ctx, cfg, input.pity, input.owned, rng);
  let owned: OwnedMap = { ...input.owned };
  let gold = input.wallet.gold;
  const results: PullResult[] = [];
  for (const id of rolled.ids) { const a = applyPull(owned, id, cfg); owned = a.owned; gold += a.gold; results.push(a.result); }
  return { wallet: { gems: input.wallet.gems - cost, gold }, pity: rolled.state, owned, results };
}

/** Deterministic RNG for tests and replays (same algorithm as DC.mulberry32). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
