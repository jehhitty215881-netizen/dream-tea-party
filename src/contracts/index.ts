/**
 * Core contracts shared by every layer. Pure types + a tiny typed EventBus, no DOM / Pixi imports.
 *
 * Layers (dependency direction is top → bottom only):
 *   ui overlay (DOM sheets, HUD)      ─┐
 *   renderer (Pixi / canvas)          ─┼→ contracts ← systems (pure logic: gacha, save, equipment, audio, battle rules)
 *   bridge (wires live game ↔ systems)─┘                     ↑
 *                                              data (CFG, CHARS, art manifest)
 * Systems never import ui/renderer. The renderer reads StatSnapshot / events, never mutates game state.
 */
export type { SaveDataV1, SaveEnvelope, SyncAdapter } from "../systems/save/saveData.ts";
export type { PullResult, PityState, BannerContext, Rarity } from "../systems/gacha/gacha.ts";
export type { Channel } from "../systems/audio/audioBus.ts";

export type BattleMode = "puzzle" | "auto" | "chain" | "tap";

/** What a stat panel shows for one character (base + equipment + set bonuses already folded in). */
export interface StatSnapshot {
  id: string;
  lv: number;
  star: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  /** Active set bonuses, e.g. ["moonflower2", "moonflower4"]. */
  sets: string[];
  /** Per-mode note when a 4pc effect does not work in that mode. */
  notEffective?: Partial<Record<BattleMode, string>>;
}

/** Animation hooks (Rive / Spine state machines or CSS). Names are the state-machine inputs the art must expose. */
export type AnimTrigger =
  | "onHover" | "onPress" | "onUnlock" | "onSummonReveal" | "onRarityUR" | "onLevelUp" | "onStarUp"
  | "onSkillCast" | "onUltimate" | "onHit" | "onDeath" | "onVictory" | "onDefeat" | "onComplete";

export interface GameEvents {
  "summon:result": { banner: "std" | "lim"; results: import("../systems/gacha/gacha.ts").PullResult[] };
  "save:written": { at: string };
  "save:error": { err: string; detail: string };
  "sync:decision": { decision: "keep-local" | "take-remote" | "in-sync" | "conflict" };
  "battle:start": { mode: BattleMode; stage: number };
  "battle:end": { mode: BattleMode; stage: number; result: "win" | "lose"; stars: number };
  "equip:changed": { charId: string; slot: string; uid: string | null };
  "screen:enter": { screen: string };
  "audio:bgm": { key: string };
  "anim:trigger": { target: string; trigger: AnimTrigger };
}

type Handler<T> = (payload: T) => void;

/** Typed pub/sub. A throwing handler is isolated so one listener cannot break the others. */
export class EventBus<E extends { [K in keyof E]: unknown } = GameEvents> {
  private readonly map = new Map<keyof E, Set<Handler<never>>>();
  on<K extends keyof E>(type: K, fn: Handler<E[K]>): () => void {
    let set = this.map.get(type); if (!set) { set = new Set(); this.map.set(type, set); }
    set.add(fn as Handler<never>);
    return () => { set!.delete(fn as Handler<never>); };
  }
  emit<K extends keyof E>(type: K, payload: E[K]): number {
    const set = this.map.get(type); if (!set) return 0;
    let n = 0;
    for (const fn of [...set]) { try { (fn as Handler<E[K]>)(payload); n++; } catch (err) { console.error("[EventBus]", String(type), err); } }
    return n;
  }
}
