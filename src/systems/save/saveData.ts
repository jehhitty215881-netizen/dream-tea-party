/**
 * SaveData v1 contract: the shape the live game keeps in localStorage under `dreamcards_save_v1`.
 * This module never changes the live format. It only reads, checks, backs up and wraps it so that a future
 * cloud sync (Supabase / PostgreSQL) can plug in through SyncAdapter without touching game code.
 */
import type { OwnedMap } from "../gacha/gacha.ts";

export const SAVE_KEY = "dreamcards_save_v1";
export const BACKUP_KEY = "dreamcards_save_v1.bak";
/** Highest inner `v` this code understands. A newer `v` is refused instead of being silently downgraded. */
export const SAVE_FORMAT_VERSION = 2;

export type BattleMode = "puzzle" | "auto" | "chain" | "tap";
export const BATTLE_MODES: readonly BattleMode[] = ["puzzle", "auto", "chain", "tap"];

export interface ModeProgress { cleared: number; sel: number; stars: Record<string, number> }

/** Fields every save must have. Everything else is kept as-is (`[key: string]: unknown`). */
export interface SaveDataV1 {
  v: number;
  gems: number;
  gold: number;
  owned: OwnedMap;
  team: unknown;
  prog: Record<BattleMode, ModeProgress>;
  pity: number;
  pityL?: number;
  upG?: 0 | 1;
  upGL?: 0 | 1;
  /** Equipment V2 store (see equipment-v2-draft.js). */
  eqv?: number;
  gear?: { version: number; items: Record<string, unknown>; equipped: Record<string, unknown>; nextUid: number };
  [key: string]: unknown;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export type LoadResult =
  | { ok: true; save: SaveDataV1 | null }
  | { ok: false; err: "invalid-json" | "invalid-shape" | "version-too-new"; detail: string; backedUp: boolean };

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** Returns a list of problems; empty means the save is usable. */
export function validateSave(x: unknown): string[] {
  const e: string[] = [];
  if (!isObj(x)) return ["not-object"];
  if (!isNum(x.v)) e.push("v");
  if (!isNum(x.gems) || x.gems < 0) e.push("gems");
  if (!isNum(x.gold) || x.gold < 0) e.push("gold");
  if (!isObj(x.owned)) e.push("owned");
  else for (const [id, o] of Object.entries(x.owned)) {
    if (!isObj(o) || !isNum(o.lv) || !isNum(o.star) || o.lv < 1 || o.star < 0) e.push("owned:" + id);
  }
  if (!isObj(x.prog)) e.push("prog");
  else for (const m of BATTLE_MODES) {
    const p = x.prog[m];
    if (p !== undefined && (!isObj(p) || !isNum(p.cleared) || p.cleared < 0)) e.push("prog:" + m);
  }
  if (x.pity !== undefined && (!isNum(x.pity) || x.pity < 0)) e.push("pity");
  return e;
}

/**
 * Reads the live save. A broken save is copied to BACKUP_KEY once (never overwriting an existing backup)
 * so the player can recover it; the caller decides whether to start fresh.
 */
export function loadSave(storage: StorageLike): LoadResult {
  const raw = storage.getItem(SAVE_KEY);
  if (raw == null) return { ok: true, save: null };
  const backup = () => { if (storage.getItem(BACKUP_KEY) == null) { storage.setItem(BACKUP_KEY, raw); return true; } return false; };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch (err) { return { ok: false, err: "invalid-json", detail: String(err), backedUp: backup() }; }
  const problems = validateSave(parsed);
  if (problems.length) return { ok: false, err: "invalid-shape", detail: problems.join(","), backedUp: backup() };
  const save = parsed as SaveDataV1;
  if (save.v > SAVE_FORMAT_VERSION) return { ok: false, err: "version-too-new", detail: String(save.v), backedUp: false };
  return { ok: true, save };
}

/** Writes only a valid save; returns the problems instead of writing a broken one. */
export function writeSave(storage: StorageLike, save: SaveDataV1): string[] {
  const problems = validateSave(save);
  if (problems.length) return problems;
  storage.setItem(SAVE_KEY, JSON.stringify(save));
  return [];
}

/* ---------- Sync (cloud later, local now) ---------- */

export interface SaveEnvelope {
  data: SaveDataV1;
  /** ISO time of the write that produced this envelope. */
  savedAt: string;
  /** Random per-device id so two phones can be told apart in a conflict. */
  device: string;
}

export interface SyncAdapter {
  readonly name: string;
  pull(): Promise<SaveEnvelope | null>;
  push(envelope: SaveEnvelope): Promise<void>;
}

export type SyncDecision = "keep-local" | "take-remote" | "in-sync" | "conflict";

/**
 * Newer savedAt wins. Same device or identical data = in sync. A remote that is newer but from another device
 * while the local copy also changed since the last sync is a conflict for the UI to ask about.
 */
export function decideSync(local: SaveEnvelope | null, remote: SaveEnvelope | null, lastSyncedAt: string | null): SyncDecision {
  if (!remote) return local ? "keep-local" : "in-sync";
  if (!local) return "take-remote";
  if (JSON.stringify(local.data) === JSON.stringify(remote.data)) return "in-sync";
  const lt = Date.parse(local.savedAt), rt = Date.parse(remote.savedAt);
  const localChanged = !lastSyncedAt || lt > Date.parse(lastSyncedAt);
  if (rt > lt) return localChanged && remote.device !== local.device ? "conflict" : "take-remote";
  return "keep-local";
}

/** Local-only adapter: keeps the last pushed envelope in storage. Swap for a Supabase adapter later. */
export class LocalSyncAdapter implements SyncAdapter {
  readonly name = "local";
  private readonly storage: StorageLike;
  private readonly key: string;
  constructor(storage: StorageLike, key = "dreamcards_sync_envelope") { this.storage = storage; this.key = key; }
  async pull(): Promise<SaveEnvelope | null> {
    const raw = this.storage.getItem(this.key);
    if (!raw) return null;
    try {
      const env = JSON.parse(raw) as SaveEnvelope;
      return validateSave(env.data).length ? null : env;
    } catch { return null; }
  }
  async push(envelope: SaveEnvelope): Promise<void> {
    const problems = validateSave(envelope.data);
    if (problems.length) throw new Error("sync-refused-invalid-save:" + problems.join(","));
    this.storage.setItem(this.key, JSON.stringify(envelope));
  }
}

export function makeEnvelope(data: SaveDataV1, device: string, now: Date = new Date()): SaveEnvelope {
  return { data: structuredClone(data), savedAt: now.toISOString(), device };
}
