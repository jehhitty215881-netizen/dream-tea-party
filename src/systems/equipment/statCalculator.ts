import type { CharacterBaseStats, DamageEstimate, DamageEstimateInput, FinalStats, StatValue } from "./types.ts";

const STAT_KEYS = ["hp", "atk", "def", "critRate", "critDmg", "elementalMastery", "dmgBonus", "resPen"] as const;
/** Rate stats are already percentages, so their pct modifiers add directly (Genshin-style: 5% + 20% = 25%). */
const RATE_KEYS = new Set<string>(["critRate", "critDmg", "dmgBonus", "resPen"]);

/** hp/atk/def/EM: pct is relative to the matching base stat, flat is additive after pct. Rate stats: pct and flat both add. */
export function calculateFinalStats(base: CharacterBaseStats, modifiers: readonly StatValue[]): FinalStats {
  const result = { ...base };
  for (const key of STAT_KEYS) {
    const pct = modifiers.filter(x => x.key === key && x.kind === "pct").reduce((sum, x) => sum + x.value, 0);
    const flat = modifiers.filter(x => x.key === key && x.kind === "flat").reduce((sum, x) => sum + x.value, 0);
    result[key] = RATE_KEYS.has(key) ? base[key] + pct + flat : base[key] * (1 + pct) + flat;
  }
  result.critRate = Math.max(0, Math.min(1, result.critRate));
  result.critDmg = Math.max(0, result.critDmg);
  result.resPen = Math.max(0, Math.min(1, result.resPen));
  return result;
}

export function estimateDamage(input: DamageEstimateInput): DamageEstimate {
  const {
    talentMultiplier, attack, dmgBonus, critRate, critDmg,
    defenseMultiplier = 1, resistance = 0, resPen = 0,
    reactionMultiplier = 1, expectedCrit = true
  } = input;
  if ([talentMultiplier, attack, dmgBonus, critRate, critDmg, defenseMultiplier, resistance, resPen, reactionMultiplier].some(x => !Number.isFinite(x))) {
    throw new Error("damage-input-must-be-finite");
  }
  const effectiveResistance = Math.max(-1, resistance - resPen);
  const resistanceMultiplier = effectiveResistance < 0
    ? 1 - effectiveResistance / 2
    : effectiveResistance < 0.75 ? 1 - effectiveResistance : 1 / (1 + 4 * effectiveResistance);
  const nonCrit = attack * talentMultiplier * (1 + dmgBonus) * defenseMultiplier * resistanceMultiplier * reactionMultiplier;
  const crit = nonCrit * (1 + critDmg);
  const rate = Math.max(0, Math.min(1, critRate));
  const expected = nonCrit * (1 + (expectedCrit ? rate * critDmg : 0));
  return { nonCrit, crit, expected };
}
