/**
 * Audio channels + BGM cross-fade on plain HTMLAudioElement (no Howler needed for what the game does).
 * Same behaviour as the live D.BGM (fade 40 ms steps, duck while a jingle plays, pause when the tab is hidden),
 * written so it can be tested without a browser: the element factory and the clock are injected.
 */

export type Channel = "bgm" | "sfx" | "voice";
export const CHANNELS: readonly Channel[] = ["bgm", "sfx", "voice"];

/** The subset of HTMLAudioElement this bus touches. */
export interface AudioLike {
  src: string;
  loop: boolean;
  volume: number;
  paused: boolean;
  currentTime: number;
  play(): Promise<void> | void;
  pause(): void;
}

export interface Clock {
  now(): number;
  every(ms: number, fn: () => void): unknown;
  cancel(handle: unknown): void;
}

export const browserClock: Clock = {
  now: () => performance.now(),
  every: (ms, fn) => setInterval(fn, ms),
  cancel: h => clearInterval(h as ReturnType<typeof setInterval>),
};

export interface AudioBusOptions {
  create: (src: string) => AudioLike;
  clock?: Clock;
  /** Default cross-fade length for BGM changes. */
  fadeMs?: number;
}

export interface TrackDef { key: string; src: string; loop?: boolean }

interface Fade { handle: unknown; done?: () => void }

export class AudioBus {
  private readonly create: (src: string) => AudioLike;
  private readonly clock: Clock;
  private readonly fadeMs: number;
  private readonly tracks = new Map<string, TrackDef>();
  private readonly els = new Map<string, AudioLike>();
  private readonly fades = new Map<AudioLike, Fade>();
  private readonly level: Record<Channel, number> = { bgm: 0.6, sfx: 0.8, voice: 1 };
  private master = 1;
  private muted = false;
  private hidden = false;
  private duckK = 1;
  current: string | null = null;

  constructor(opts: AudioBusOptions) {
    this.create = opts.create;
    this.clock = opts.clock ?? browserClock;
    this.fadeMs = opts.fadeMs ?? 600;
  }

  register(defs: readonly TrackDef[]): void { for (const d of defs) this.tracks.set(d.key, d); }

  /** Effective volume for a channel right now (master × channel × duck, 0 when muted or hidden). */
  volumeOf(ch: Channel): number {
    if (this.muted || this.hidden) return 0;
    return clamp01(this.master * this.level[ch] * (ch === "bgm" ? this.duckK : 1));
  }

  setMaster(v: number): void { this.master = clamp01(v); this.applyBgmVolume(); }
  setChannel(ch: Channel, v: number): void { this.level[ch] = clamp01(v); if (ch === "bgm") this.applyBgmVolume(); }
  setMuted(m: boolean): void { this.muted = m; m ? this.pauseAll() : this.resume(); }
  /** Call from document.visibilitychange. */
  setHidden(h: boolean): void { this.hidden = h; h ? this.pauseAll() : this.resume(); }

  private el(key: string): AudioLike | null {
    const def = this.tracks.get(key); if (!def) return null;
    let a = this.els.get(key);
    if (!a) { a = this.create(def.src); a.loop = def.loop ?? true; a.volume = 0; this.els.set(key, a); }
    return a;
  }

  /** Cross-fade to another BGM. Same key = nothing happens (no restart). */
  playBgm(key: string, fadeMs = this.fadeMs): void {
    if (key === this.current) { this.resume(); return; }
    const prev = this.current ? this.els.get(this.current) : undefined;
    const next = this.el(key); if (!next) return;
    this.current = key;
    if (prev) this.fade(prev, 0, fadeMs, () => prev.pause());
    next.currentTime = 0;
    next.volume = 0;
    if (this.volumeOf("bgm") > 0) safePlay(next);
    this.fade(next, this.volumeOf("bgm"), fadeMs);
  }

  stopBgm(fadeMs = this.fadeMs): void {
    const a = this.current ? this.els.get(this.current) : undefined;
    this.current = null;
    if (a) this.fade(a, 0, fadeMs, () => a.pause());
  }

  /** Lower BGM to `to` (default 25%) for `holdMs`, then fade back (victory / defeat jingles). */
  duck(holdMs: number, to = 0.25): void {
    this.duckK = to; this.applyBgmVolume(200);
    const t0 = this.clock.now();
    const h = this.clock.every(40, () => {
      if (this.clock.now() - t0 < holdMs) return;
      this.clock.cancel(h); this.duckK = 1; this.applyBgmVolume(900);
    });
  }

  /** One-shot effect on the sfx or voice channel. */
  playOnce(key: string, ch: Exclude<Channel, "bgm"> = "sfx"): AudioLike | null {
    const def = this.tracks.get(key); if (!def) return null;
    const v = this.volumeOf(ch); if (v <= 0) return null;
    const a = this.create(def.src); a.loop = false; a.volume = v; safePlay(a); return a;
  }

  /** Retry after a user gesture (mobile browsers block the first play()). */
  resume(): void {
    const a = this.current ? this.els.get(this.current) : undefined;
    if (!a || this.volumeOf("bgm") <= 0) return;
    if (a.paused) safePlay(a);
    this.fade(a, this.volumeOf("bgm"), 300);
  }

  private pauseAll(): void { for (const a of this.els.values()) { this.stopFade(a); a.pause(); } }

  private applyBgmVolume(ms = 150): void {
    const a = this.current ? this.els.get(this.current) : undefined;
    if (a) this.fade(a, this.volumeOf("bgm"), ms);
  }

  private stopFade(a: AudioLike): void {
    const f = this.fades.get(a); if (f) { this.clock.cancel(f.handle); this.fades.delete(a); }
  }

  /** Linear volume ramp in 40 ms steps, like the live game. A new fade on the same element replaces the old one. */
  fade(a: AudioLike, to: number, ms: number, done?: () => void): void {
    this.stopFade(a);
    const from = a.volume, t0 = this.clock.now(), target = clamp01(to);
    if (ms <= 0) { a.volume = target; done?.(); return; }
    const handle = this.clock.every(40, () => {
      const k = Math.min(1, (this.clock.now() - t0) / ms);
      a.volume = clamp01(from + (target - from) * k);
      if (k >= 1) { this.stopFade(a); done?.(); }
    });
    this.fades.set(a, { handle, done });
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
function safePlay(a: AudioLike): void {
  try { const p = a.play(); if (p && typeof (p as Promise<void>).catch === "function") (p as Promise<void>).catch(() => {}); } catch { /* blocked until next gesture */ }
}
