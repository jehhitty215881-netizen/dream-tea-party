import assert from "node:assert/strict";
import { AudioBus, type AudioLike, type Clock } from "../src/systems/audio/audioBus.ts";
import { EventBus } from "../src/contracts/index.ts";

/* fake clock: every() callbacks run when we advance time */
class FakeClock implements Clock {
  t = 0; private next = 1; private timers = new Map<number, { ms: number; fn: () => void; due: number }>();
  now() { return this.t; }
  every(ms: number, fn: () => void) { const id = this.next++; this.timers.set(id, { ms, fn, due: this.t + ms }); return id; }
  cancel(h: unknown) { this.timers.delete(h as number); }
  advance(ms: number) {
    const end = this.t + ms;
    while (true) {
      let pick: [number, { ms: number; fn: () => void; due: number }] | null = null;
      for (const e of this.timers) if (e[1].due <= end && (!pick || e[1].due < pick[1].due)) pick = e;
      if (!pick) break;
      this.t = pick[1].due; pick[1].due += pick[1].ms; pick[1].fn();
    }
    this.t = end;
  }
}
class FakeAudio implements AudioLike {
  loop = false; volume = 1; paused = true; currentTime = 0; plays = 0;
  src: string;
  constructor(src: string) { this.src = src; }
  play() { this.paused = false; this.plays++; }
  pause() { this.paused = true; }
}

const clock = new FakeClock();
const made: FakeAudio[] = [];
const bus = new AudioBus({ create: src => { const a = new FakeAudio(src); made.push(a); return a; }, clock, fadeMs: 600 });
bus.register([{ key: "main", src: "audio/bgm.mp3" }, { key: "boss", src: "audio/boss.mp3" }, { key: "win", src: "audio/win.mp3", loop: false }]);
bus.setChannel("bgm", 0.5);

/* fade in */
bus.playBgm("main");
const main = made[0]!;
assert.equal(main.paused, false); assert.equal(main.loop, true);
clock.advance(300); assert.ok(main.volume > 0.2 && main.volume < 0.3, "half-way " + main.volume);
clock.advance(400); assert.equal(main.volume, 0.5);

/* same key: no restart */
bus.playBgm("main"); assert.equal(main.plays, 1);

/* cross-fade */
bus.playBgm("boss"); const boss = made[1]!;
clock.advance(700);
assert.equal(main.volume, 0); assert.equal(main.paused, true);
assert.equal(boss.volume, 0.5); assert.equal(bus.current, "boss");

/* duck and recover */
bus.duck(1000, 0.2);
clock.advance(250); assert.ok(Math.abs(boss.volume - 0.1) < 1e-9, "ducked " + boss.volume);
clock.advance(2000); assert.ok(Math.abs(boss.volume - 0.5) < 1e-9, "recovered " + boss.volume);

/* hidden tab / mute */
bus.setHidden(true); assert.equal(boss.paused, true); assert.equal(bus.volumeOf("bgm"), 0);
bus.setHidden(false); clock.advance(400); assert.equal(boss.paused, false); assert.equal(boss.volume, 0.5);
bus.setMuted(true); assert.equal(bus.playOnce("win"), null, "muted sfx do not play");
bus.setMuted(false);
const jingle = bus.playOnce("win") as FakeAudio; assert.equal(jingle.loop, false); assert.equal(jingle.volume, 0.8);

/* master scales everything */
bus.setMaster(0.5); clock.advance(200); assert.equal(boss.volume, 0.25);

/* unknown track is ignored */
bus.playBgm("nope"); assert.equal(bus.current, "boss");

/* EventBus */
const ev = new EventBus();
const seen: string[] = [];
const off = ev.on("screen:enter", p => seen.push(p.screen));
ev.on("screen:enter", () => { throw new Error("listener bug"); });
const origErr = console.error; console.error = () => {};
assert.equal(ev.emit("screen:enter", { screen: "dex" }), 1, "a throwing listener does not stop the others");
console.error = origErr;
off(); ev.emit("screen:enter", { screen: "home" });
assert.deepEqual(seen, ["dex"]);

console.log("audio-contracts: all assertions passed");
