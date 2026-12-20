// Helper for tests/gacha_parity.py: replays the live game's pulls with the TS module and prints the ids.
import { DEFAULT_GACHA_CONFIG, mulberry32, nextPull, rollSummon, type BannerContext, type PityState } from "../src/systems/gacha/gacha.ts";
import { readFileSync } from "node:fs";
const input = JSON.parse(readFileSync(process.argv[2]!, "utf8"));
const out: Record<string, unknown> = {};
for (const b of input.banners) {
  const ctx: BannerContext = b.ctx;
  const cfg = { ...DEFAULT_GACHA_CONFIG, ...input.cfg };
  const rng = mulberry32(b.seed);
  let s: PityState = { pity: 0, spark: 0 };
  const singles: string[] = [];
  for (let i = 0; i < b.singles; i++) { const r = nextPull(ctx, cfg, s, rng); singles.push(r.id); s = r.state; }
  const tens: string[][] = [];
  for (let i = 0; i < b.tens; i++) { const r = rollSummon(10, ctx, cfg, s, b.owned, rng); tens.push(r.ids); s = r.state; }
  out[b.name] = { singles, tens, state: s };
}
console.log(JSON.stringify(out));
