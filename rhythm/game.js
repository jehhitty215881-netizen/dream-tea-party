/* 夢境茶會・節奏舞台(2026-12-24)。在主遊戲裡用 iframe 開(../rhythm-host.js),獎勵和最高分由主遊戲存檔。
 * 時間軸:一律用音訊時鐘(AudioContext.currentTime)換算,不用畫面影格計時。
 * lat = 瀏覽器回報的輸出延遲 + 玩家校正值(adj);畫面和判定都用扣掉 lat 之後的「耳朵聽到的時間」。
 * songs.json:歌單;charts/<歌>.json:beats / bars(秒)、short = 短版結束、easy / normal / hard / hell = [時間, 軌道 0~3, 種類 t 點 h 長按 f 上滑, 長按結束] */
{
let HOST = null; try { HOST = parent !== window && parent.DC && parent.DC.Rhythm || null; } catch (e) { /* 單獨開這頁也能玩,只是沒有獎勵 */ }
const EN = !!(HOST && HOST.lang() === 'en'), L = (zh, en) => EN ? en : zh, VER = (/\?v=[^&]*/.exec(document.currentScript.src) || [''])[0];
if (EN) { document.documentElement.lang = 'en'; document.querySelectorAll('[data-en]').forEach(e => { e.textContent = e.dataset.en; }); document.querySelectorAll('[data-la]').forEach(e => e.setAttribute('aria-label', e.dataset.la)); }
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WIN = { easy: [.055, .11, .16], normal: [.045, .09, .135], hard: [.035, .075, .115], hell: [.03, .06, .095] };   // 完美 / 很棒 / 還行
const DN = { easy: L('簡單', 'Easy'), normal: L('普通', 'Normal'), hard: L('困難', 'Hard'), hell: L('地獄', 'Hell') }, SPD0 = { easy: 5, normal: 6, hard: 7, hell: 8 };   // 難度名稱、預設珠子速度
const JN = [L('完美', 'Perfect'), L('很棒', 'Great'), L('還行', 'Good'), L('漏掉', 'Miss')], JC = ['#ffe08a', '#9fe3ff', '#b9e6b3', '#9d90bd'], JV = [1, .8, .5, 0], LC = ['#ffc65c', '#5c9dff', '#b07cff', '#ff7fbf'];
let S = { adj: 0, sp: {}, vm: 100, vh: 100, snd: 'tap', song: 'idol', diff: 'easy', len: 'short', who: 'song', best: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem('dtp-rhythm') || '{}')); } catch (e) { /* 沒有儲存空間 */ }
if (!DN[S.diff]) S.diff = 'easy'; if (!S.sp) S.sp = {}; if (!['beat', 'tap', 'off'].includes(S.snd)) S.snd = 'tap';
const spd = () => S.sp[S.diff] || SPD0[S.diff], bestKey = () => S.song + '-' + S.diff + '-' + S.len,
  best = () => HOST ? HOST.best(bestKey()) : S.best[bestKey()] || 0;   // 在主遊戲裡:最高分存在遊戲存檔,會跟著備份碼走
const save = () => { try { localStorage.setItem('dtp-rhythm', JSON.stringify(S)); } catch (e) { /* 同上 */ } };
const show = id => document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id));

/* ---------- 聲音 ---------- */
let ac, buf, C, est = null, latNow = 0;
const audio = () => { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); if (ac.state !== 'running') ac.resume(); return ac; };
const sync = () => { const d = ac.currentTime - performance.now() / 1000; est = est === null || Math.abs(d - est) > .08 ? d : est + (d - est) * .04; };
const acAt = ms => ms / 1000 + est;                       // performance 時間 → 音訊時鐘
const devLat = () => Math.min(.5, ac.outputLatency || ac.baseLatency || 0);

let SL = [], cur = null, tok = 0; const bytes = {};
/* 換歌時才下載那一首;解碼後的歌很佔記憶體,只留目前這首 */
async function load() {
  const me = ++tok, id = S.song, go = $('go'), say = t => { if (me === tok) go.textContent = t; }; go.disabled = true; buf = C = null; say(L('載入中…', 'Loading…'));
  try {
    const c = await (await fetch('charts/' + id + '.json' + VER)).json();
    if (!bytes[id]) {
      const q = await fetch('../' + SL.find(x => x.id === id).src); if (!q.ok) throw new Error(q.status); const rd = q.body.getReader(), parts = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; if (me !== tok) { rd.cancel(); return; } parts.push(value); n += value.length; say(L('載入歌曲 ', 'Loading song ') + (n / 1048576).toFixed(1) + ' MB'); }
      const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } bytes[id] = all;
    }
    if (me !== tok) return; let d = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(bytes[id].slice().buffer); if (me !== tok) return;
    const x = SL.find(y => y.id === id);
    if (x.loop) {   // 很短的循環曲:接成好幾遍
      const e = new AudioBuffer({ numberOfChannels: d.numberOfChannels, length: d.length * x.loop, sampleRate: d.sampleRate });
      for (let c = 0; c < d.numberOfChannels; c++) for (let i = 0; i < x.loop; i++) e.copyToChannel(d.getChannelData(c), c, i * d.length); d = e;
    }
    C = c; buf = d; cur = SL.find(x => x.id === id); go.disabled = false; go.textContent = L('開始', 'Start');
  } catch (e) { if (me === tok) { go.disabled = false; go.textContent = L('載入失敗，按這裡再試一次', 'Load failed. Tap to retry'); } }
}
const mmss = x => { x = Math.round(x); return L(Math.floor(x / 60) + ' 分 ' + x % 60 + ' 秒', Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0')); };
const leader = () => HOST && HOST.leader(), artOf = x => '../' + (S.who === 'leader' && leader() ? leader().art : x.art);
function pick(d) { const i = (SL.findIndex(x => x.id === S.song) + d + SL.length) % SL.length; choose(SL[i].id); }
function choose(id) { const same = id === S.song; S.song = id; save(); menu(); if (!same || !buf) load(); }
const gradeOf = sc => sc >= 950000 ? 'S' : sc >= 860000 ? 'A' : sc >= 720000 ? 'B' : 'C';
/* 歌單:右邊列出每種難度打過的最好評價 */
function songList() {
  const bestOf = (id, d) => Math.max(...['short', 'full'].map(l => { const k = id + '-' + d + '-' + l; return HOST ? HOST.best(k) : S.best[k] || 0; }));
  $('rows').replaceChildren(...SL.map(x => {
    const b = document.createElement('button'), el = (t, v) => { const e = document.createElement(t); e.textContent = v; b.append(e); };
    b.className = 'sr'; b.setAttribute('aria-current', x.id === S.song); b.onclick = () => choose(x.id);
    el('b', x.title); el('small', L(x.sub, x.sub_en) + '・' + mmss(x.dur)); el('span', Object.keys(DN).filter(d => bestOf(x.id, d)).map(d => DN[d] + ' ' + gradeOf(bestOf(x.id, d))).join('\n')); return b;
  })); show('list'); const c = $('rows').querySelector('[aria-current=true]'); if (c) c.scrollIntoView({ block: 'center' });
}

/* ---------- 音效(程式產生,沒有外部檔案):點 = 鼓,上滑 = 拍手 ----------
 * tap :點到才響,沒點就沒聲音(預設)
 * beat:提前排進音訊時鐘,和歌完全對拍,但漏掉的第一顆還是會響(聲音要先送出去,來不及收回)   off:關
 * 示範播放一律用 beat */
const SFN = { tap: L('點到才響', 'on tap'), beat: L('自動跟拍', 'on beat'), off: L('關閉', 'off') }, SONG = .74, vol = k => { const v = Number(S[k]); return Number.isFinite(v) ? (Math.max(0, Math.min(100, v)) / 100) ** 2 : 1; };   // 滑桿 0~100,平方後才是實際音量(每一格聽起來差不多);100 = 原本的音量
 let SB = null;
function sounds() {
  if (SB) return SB; const sr = ac.sampleRate, TAU = 6.28318;
  const mk = (d, f) => { const b = ac.createBuffer(1, Math.ceil(d * sr), sr), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = f(t) * Math.min(1, t / .0005) * Math.min(1, (d - t) / .004); } return b; };
  const s = (f, t) => Math.sin(TAU * f * t), e = (t, k) => t < 0 ? 0 : Math.exp(-t / k);
  const band = (f, q) => { const w = TAU * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, c = 2 * Math.cos(w); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const next = () => { const x = Math.random() * 2 - 1, y = (al * (x - x2) + c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; for (let i = 0; i < 400; i++) next(); return next; };   // 帶通雜音,先跑一小段讓第一下就夠力
  /* 鼓:音高從 hi 快速掉到 lo。手機喇叭放不出很低的聲音,所以主體留在 200Hz 以上,再加一點鼓皮聲 */
  const drum = (hi, lo, len, skin) => { const n = band(1900, .8); let ph = 0; return t => { ph += TAU * (lo + (hi - lo) * e(t, .018)) / sr; return .5 * Math.sin(ph) * e(t, len) + .2 * Math.sin(ph * 1.6) * e(t, len * .5) + skin * n() * e(t, .012); }; };
  const n1 = band(1500, .9), n2 = band(3200, .8), n3 = band(6500, .9);
  return SB = {
    t: mk(.18, drum(560, 215, .045, .9)),                                                                     // 點:鼓點「咚」
    h: mk(.30, drum(470, 195, .085, .7)),                                                                     // 長按開始:低一點、長一點的鼓
    e: mk(.07, t => .5 * n3() * e(t, .012)),                                                                  // 長按放開:輕輕一下
    f: mk(.20, t => { const k = e(t, .022) + .22 * e(t - .012, .03); return (1.15 * n1() + .8 * n2()) * k; }),   // 上滑:拍手「啪」
    c: mk(.7, t => [1319, 1661, 1976, 2637].reduce((a, f, i) => a + (t > i * .06 ? .17 * s(f, t - i * .06) * e(t - i * .06, .13) : 0), 0)),     // 連擊 50、100…
    r: mk(1.5, t => [659, 831, 988, 1319, 1661].reduce((a, f, i) => a + (t > i * .1 ? .16 * (s(f, t - i * .1) + .3 * s(f * 2, t - i * .1)) * e(t - i * .1, .3) : 0), 0)) // 結算
  };
}
function sfx(k, at, vol = 1, out) { if (!ac || S.snd === 'off') return; const b = ac.createBufferSource(), v = ac.createGain(); b.buffer = sounds()[k]; v.gain.value = vol; b.connect(v).connect(out || ac.destination); b.start(at || 0); }
/* 把接下來 0.16 秒內的音效排好 */
function plan(now) {
  if (S.snd === 'off' || S.snd === 'tap' && !P.auto) return; const x = rawT(now) + .16;
  for (const n of P.notes) {
    if (n.t > x) break;
    if (!n.s1) { n.s1 = 1; if (n.st === 0 && P.lost < 1 && P.t0 + n.t > ac.currentTime && !(P.lastS === n.t && P.lastK === n.k)) { sfx(n.k, P.t0 + n.t, 1, P.bus); P.lastS = n.t; P.lastK = n.k; } }   // 雙押只響一聲
    if (n.e && !n.s2 && n.e <= x) { n.s2 = 1; if (n.st < 2 && P.lost < 1) sfx('e', P.t0 + n.e, 1, P.bus); }
  }
}

/* ---------- 圖 ---------- */
const img = s => { const i = new Image(); i.src = '../assets/ui/moon/orb-' + s + '.webp?v=11'; return i; }, NI = ['gold', 'blue', 'purple', 'heart'].map(img), IDOL = $('art');   // 背景角色跟著歌換
const cv = $('cv'), g = cv.getContext('2d'); let W = 0, H = 0, bg, JY, HZ;
function size() {
  const r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); JY = H * .82; HZ = H * .08;
  bg = document.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d');
  const a = b.createLinearGradient(0, 0, 0, H); const hell = S.diff === 'hell'; a.addColorStop(0, hell ? '#a8285f' : '#6a48c4'); a.addColorStop(.5, hell ? '#541a4f' : '#3a2378'); a.addColorStop(1, '#1d1238');   // 地獄:舞台變成紅色
  b.fillStyle = a; b.fillRect(0, 0, W, H);
  if (IDOL.complete && IDOL.naturalWidth) { const h = H * .56, w = h * IDOL.naturalWidth / IDOL.naturalHeight; b.globalAlpha = .5; b.drawImage(IDOL, (W - w) / 2, H * .07, w, h); b.globalAlpha = 1; }
  const t = b.createLinearGradient(0, H * .3, 0, H * .7); t.addColorStop(0, '#1d123800'); t.addColorStop(1, '#1d1238e0'); b.fillStyle = t; b.fillRect(0, 0, W, H);
}
addEventListener('resize', () => { if (P) size(); });
/* 透視:p = 0 遠方 → 1 底線 */
const per = p => 1 / (1 + 2.6 * (1 - p)), Y = p => HZ + (JY - HZ) * (per(p) - per(0)) / (1 - per(0)), LW = () => Math.min(W * .96, 560) / 4;
const X = (lane, p) => W / 2 + (lane - 2) * LW() * per(p);

/* ---------- 遊玩 ---------- */
let P = null;
const rawT = ms => acAt(ms) - P.t0, T = ms => rawT(ms) - P.lat;
function begin(auto) {
  audio(); est = null; sync(); const short = S.len === 'short', cut = short ? C.short : buf.duration;
  preStop(); P = { auto, cut, notes: C[S.diff].filter(n => (n[3] || n[0]) < cut - .6).map(n => ({ t: n[0], l: n[1], k: n[2], e: n[3], st: 0 })), win: WIN[S.diff], j: [0, 0, 0, 0], combo: 0, max: 0, pts: 0, err: [], fx: [], ptr: {}, flash: [-9, -9, -9, -9], paused: false, lost: 0, lat: devLat() + S.adj, from: 0 };
  P.units = P.notes.reduce((a, n) => a + (n.k === 'h' ? 2 : 1), 0);
  show('play'); $('pause').classList.remove('on'); $('cnt').style.display = 'none'; $('sc').textContent = '0'; $('acc').textContent = auto ? L('示範', 'Demo') : ''; size(); startAt(-1.6); requestAnimationFrame(loop);
}
function startAt(pos) {   // pos 可以是負的:先空一段再開始
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf; s.connect(v).connect(ac.destination);
  const when = ac.currentTime + .08; P.t0 = when - pos; s.start(when + Math.max(0, -pos), Math.max(0, pos));
  const sg = SONG * vol('vm'); v.gain.setValueAtTime(sg, when); { v.gain.setValueAtTime(sg, P.t0 + P.cut - (P.cut < buf.duration ? 2 : .8));   /* 結尾淡出 */ v.gain.linearRampToValueAtTime(0, P.t0 + P.cut); }
  P.bus = ac.createGain(); P.bus.gain.value = .75 * vol('vh'); P.bus.connect(ac.destination); for (const n of P.notes) if (n.st === 0) n.s1 = n.s2 = 0; P.lastS = -1; sounds();   // 繼續時重新排音效
  P.src = s; P.paused = false;
}
const stop = () => { if (P.bus) P.bus.disconnect(); try { P.src.stop(); } catch (e) { /* 還沒開始 */ } };
function pause() { if (!P || P.paused || P.over) return; P.at = Math.max(-1.6, rawT(performance.now())); stop(); P.paused = true; P.ptr = {}; P.notes.forEach(n => { if (n.st === 1) finish(n, 3, true); }); $('pause').classList.add('on'); }
function resume() {   // 倒退 2 秒,倒數完再繼續;倒退那段的珠子不重算
  $('pause').classList.remove('on'); const c = $('cnt'), me = P; c.style.display = 'flex'; let k = 3; audio();
  const step = () => { if (P !== me) return; if (document.hidden) { c.style.display = 'none'; $('pause').classList.add('on'); return; } if (k === 0) { c.style.display = 'none'; est = null; sync(); P.lat = devLat() + S.adj; startAt(Math.max(-1.6, P.at - 1.5)); requestAnimationFrame(loop); return; } c.textContent = k--; sfx('e', 0, .8); setTimeout(step, 600); }; step();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (cal) calStop(); } });

function score(j, lane, text) {
  P.j[j]++; if (j < 3) { P.combo++; P.lost = 0; P.max = Math.max(P.max, P.combo); if (P.combo % 50 === 0) sfx('c', 0, .8, P.bus); } else { P.combo = 0; P.lost++; }
  P.pts += JV[j]; P.word = { j, at: performance.now(), text }; if (j < 3) P.fx.push({ l: lane, at: performance.now(), j });
  $('sc').textContent = pts().toLocaleString();
}
const pts = () => Math.round(900000 * P.pts / P.units + 100000 * P.max / P.units);
function finish(n, j, tail) { n.st = 2; if (j < 3 && S.snd === 'tap' && !P.auto) sfx('e', 0, 1, P.bus); score(j, n.l, tail && j === 3 ? L('放太早', 'Let go early') : null); }
function hit(n, dt, id) {
  const a = Math.abs(dt), j = a <= P.win[0] ? 0 : a <= P.win[1] ? 1 : 2; if (!P.auto) P.err.push(dt); if (S.snd === 'tap' && !P.auto) sfx(n.k, P.t0 + n.t, 1, P.bus);   // 時間已過就立刻響;點太早則等到拍子上
  if (n.k === 'h') { n.st = 1; n.id = id; score(j, n.l); } else { n.st = 2; score(j, n.l); }
}
const near = (l, t) => { let b = null; for (const n of P.notes) { if (n.t > t + P.win[2]) break; if (n.st === 0 && !n.arm && n.l === l && t - n.t <= P.win[2]) { b = n; break; } } return b; };
function down(e) {
  e.preventDefault(); if (!P || P.paused || P.auto) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left; if (e.clientY - r.top < H * .3) return;
  const f = (x - W / 2) / LW() + 2, l = Math.max(0, Math.min(3, Math.floor(f))), ms = Math.min(performance.now(), e.timeStamp || performance.now()), t = T(ms);
  let n = near(l, t); if (!n) { const fr = f - l, o = fr < .22 ? l - 1 : fr > .78 ? l + 1 : -1; if (o >= 0 && o < 4) n = near(o, t); }   // 點在邊界上時,也看隔壁軌
  P.flash[n ? n.l : l] = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* 不支援 */ }
  if (!n) return; if (n.k === 'f') { n.arm = 1; P.ptr[e.pointerId] = { n, x: e.clientX, y: e.clientY, dt: t - n.t, at: ms }; } else hit(n, t - n.t, e.pointerId);
}
function move(e) { if (!P) return; const q = P.ptr[e.pointerId]; if (q && q.n.st === 0 && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 18) { hit(q.n, q.dt); q.n.up = performance.now(); delete P.ptr[e.pointerId]; } }
function up(e) {
  if (!P || P.paused) return; const q = P.ptr[e.pointerId]; if (q) { if (q.n.st === 0) { q.n.st = 2; score(2, q.n.l, L('要往上滑', 'Swipe up')); } delete P.ptr[e.pointerId]; }
  for (const n of P.notes) if (n.st === 1 && n.id === e.pointerId) { const d = n.e - T(Math.min(performance.now(), e.timeStamp || 1e15)); finish(n, d < .16 ? 0 : d < .3 ? 1 : 3, true); }
}
cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
/* 電腦:D F J K,上滑用同一顆鍵即可 */
const KEY = { d: 0, f: 1, j: 2, k: 3 };
addEventListener('keydown', e => { const l = KEY[e.key.toLowerCase()]; if (l === undefined || e.repeat || !P || P.paused || P.auto) return; const t = T(e.timeStamp), n = near(l, t); P.flash[l] = performance.now(); if (n) hit(n, t - n.t, 'k' + l); });
addEventListener('keyup', e => { const l = KEY[e.key.toLowerCase()]; if (l !== undefined && P) up({ pointerId: 'k' + l, timeStamp: e.timeStamp }); });

const app = () => 1.9 - spd() * .14;   // 珠子從遠方到底線要幾秒
function loop(now) {
  if (!P || P.paused) return; now = performance.now(); sync(); plan(now); const t = T(now), A = app();
  for (const n of P.notes) {
    if (n.st === 2) continue; if (n.t > t + .5) break;
    if (P.auto) { if (n.st === 0 && t >= n.t) { P.flash[n.l] = now; hit(n, 0, 'a'); if (n.k === 'f') n.up = now; } }
    else if (n.st === 0 && t - n.t > (n.arm ? .3 : P.win[2])) { n.st = 2; score(n.arm ? 2 : 3, n.l, n.arm ? L('要往上滑', 'Swipe up') : null); }
    if (n.st === 1 && t >= n.e) finish(n, 0, true);
  }
  draw(now, t, A); $('bar').style.transform = `scaleX(${Math.max(0, Math.min(1, t / P.cut))})`;
  if (t > P.cut + .2) { P.over = true; stop(); const q = P; setTimeout(() => { if (P === q) q.auto ? menu() : result(); }, 300); return; }
  requestAnimationFrame(loop);
}
function draw(now, t, A) {
  let bi = 0; const bs = C.beats; { let a = 0, b = bs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (bs[m] <= t) a = m; else b = m - 1; } bi = a; }
  const ph = Math.max(0, 1 - Math.max(0, t - bs[bi]) / .35), lw = LW(), z = calm ? 1 : 1 + ph * .008;
  g.drawImage(bg, -W * (z - 1) / 2, -H * (z - 1) / 2, W * z, H * z);
  // 跑道
  const lane = (l, c, p0 = 0, p1 = 1.16) => { g.beginPath(); g.moveTo(X(l, p0), Y(p0)); g.lineTo(X(l + 1, p0), Y(p0)); g.lineTo(X(l + 1, p1), Y(p1)); g.lineTo(X(l, p1), Y(p1)); g.fillStyle = c; g.fill(); };
  for (let l = 0; l < 4; l++) { lane(l, l % 2 ? '#1a0f38b8' : '#251650b8'); const f = 1 - (now - P.flash[l]) / 220; if (f > 0) { g.globalAlpha = f * .45; lane(l, LC[l], .35); g.globalAlpha = 1; } }
  g.strokeStyle = '#d9d6ea59'; g.lineWidth = 1.5; for (let l = 0; l <= 4; l++) { g.beginPath(); g.moveTo(X(l, 0), Y(0)); g.lineTo(X(l, 1.16), Y(1.16)); g.stroke(); }
  g.strokeStyle = '#d9d6ea40'; for (const b of C.bars) { const p = 1 - (b - t) / A; if (p > 0 && p < 1) { g.beginPath(); g.moveTo(X(0, p), Y(p)); g.lineTo(X(4, p), Y(p)); g.stroke(); } }
  // 底線
  g.lineWidth = 4; g.strokeStyle = '#f6f1ff'; g.beginPath(); g.moveTo(X(0, 1), JY); g.lineTo(X(4, 1), JY); g.stroke();
  for (let l = 0; l < 4; l++) { g.beginPath(); g.arc(X(l + .5, 1), JY, lw * .4 * (1 + (calm ? 0 : ph * .04)), 0, 7); g.fillStyle = '#1d123899'; g.fill(); g.lineWidth = 3; g.strokeStyle = LC[l]; g.stroke(); }
  // 連擊 / 判定(畫在珠子後面,不擋視線)
  g.textAlign = 'center'; g.lineJoin = 'round'; const txt = (s, x, y, px, c) => { g.font = `800 ${px}px "Noto Sans TC","PingFang TC",sans-serif`; g.lineWidth = px * .16; g.strokeStyle = '#1d1238cc'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
  g.globalAlpha = .75; if (P.combo > 4) { const pop = P.word ? Math.max(0, 1 - (now - P.word.at) / 120) : 0; txt(P.combo, W / 2, H * .4, 58 * (1 + (calm ? 0 : pop * .1)), '#fff'); txt(L('連擊', 'COMBO'), W / 2, H * .4 + 24, 15, '#d9d6ea'); }
  g.globalAlpha = 1; if (P.word && now - P.word.at < 520) { g.globalAlpha = Math.min(1, 2 - (now - P.word.at) / 260); txt(P.word.text || JN[P.word.j], W / 2, H * .6, 30, JC[P.word.j]); g.globalAlpha = 1; }
  // 珠子(遠的先畫)
  const vis = P.notes.filter(n => (n.st < 2) && n.t < t + A && (n.e || n.t) > t - .3);
  for (const n of vis) if (n.k === 'h') { const a = n.st === 1 ? 1 : Math.min(1.1, 1 - (n.t - t) / A), b = Math.max(0, 1 - (n.e - t) / A); if (a > b) { const w = .3; g.beginPath(); g.moveTo(X(n.l + .5 - w, b), Y(b)); g.lineTo(X(n.l + .5 + w, b), Y(b)); g.lineTo(X(n.l + .5 + w, a), Y(a)); g.lineTo(X(n.l + .5 - w, a), Y(a)); g.fillStyle = LC[n.l] + (n.st === 1 ? 'e6' : '99'); g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); } }
  for (let i = vis.length - 1; i >= 0; i--) {
    const n = vis[i], p = n.st === 1 ? 1 : 1 - (n.t - t) / A; if (p < 0 || p > 1.16) continue; const s = lw * .92 * per(p), x = X(n.l + .5, p), y = Y(p);
    const tw = vis.find(m => m !== n && m.t === n.t && m.l > n.l && m.st === 0); if (tw && n.st === 0) { g.lineWidth = 5 * per(p); g.strokeStyle = '#ffffffb3'; g.beginPath(); g.moveTo(x, y); g.lineTo(X(tw.l + .5, p), y); g.stroke(); }
    g.globalAlpha = Math.min(1, p * 5); if (NI[n.l].complete) g.drawImage(NI[n.l], x - s / 2, y - s / 2, s, s);
    if (n.k === 'f') { const q = s * .34; for (let k = 0; k < 2; k++) { const yy = y - s * (.62 + k * .26) - (calm ? 0 : ((now / 14 + k * 4) % 10) * per(p) * .5); g.beginPath(); g.moveTo(x - q, yy + q * .55); g.lineTo(x, yy); g.lineTo(x + q, yy + q * .55); g.lineWidth = 6 * per(p); g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 3 * per(p); g.strokeStyle = '#ff5fa8'; g.stroke(); } }
    g.globalAlpha = 1;
  }
  // 打擊效果
  P.fx = P.fx.filter(f => now - f.at < 340);
  for (const f of P.fx) { const k = (now - f.at) / 340, x = X(f.l + .5, 1); g.globalAlpha = 1 - k; g.lineWidth = 5 * (1 - k) + 1; g.strokeStyle = JC[f.j]; g.beginPath(); g.arc(x, JY, lw * (.4 + k * .4), 0, 7); g.stroke();
    if (!calm) { g.fillStyle = JC[f.j]; for (let i = 0; i < 8; i++) { const a = i * .785 + f.l, r = lw * (.35 + k * .75); g.beginPath(); g.arc(x + Math.cos(a) * r, JY + Math.sin(a) * r * .8 - k * 14, 4 * (1 - k), 0, 7); g.fill(); } } g.globalAlpha = 1; }
  if (t < 0) txt(P.auto ? L('示範', 'Demo') : L('準備', 'Ready'), W / 2, H * .5, 40, '#ffe08a');
}

/* ---------- 結算 ---------- */
let sug = 0;
function result() {
  const sc = pts(), n = P.j.reduce((a, b) => a + b, 0) || 1, g0 = gradeOf(sc), key = bestKey(), was = best(), full = !P.j[3];
  $('gr').textContent = g0; $('fc').textContent = P.j[0] === n ? L('全部完美！', 'All Perfect!') : full ? L('全部接到！Full Combo', 'Full Combo!') : ''; $('rs').textContent = sc.toLocaleString();
  $('rn').textContent = cur.title; $('rt').textContent = `${DN[S.diff]}・${S.len === 'short' ? L('短版', 'Short') : L('完整', 'Full')}・${L('最高連擊', 'Max combo')} ${P.max}${sc > was ? L('・新紀錄', '・New record') : ''}`;
  if (HOST) $('rw').textContent = HOST.settle({ key, score: sc, grade: g0, full, hit: (n - P.j[3]) / n }); else if (sc > was) { S.best[key] = sc; save(); }
  $('js').innerHTML = JN.map((x, i) => `<div class="j"><span>${x}</span><div><i style="width:${P.j[i] / n * 100}%;background:${JC[i]}"></i></div><b>${P.j[i]}</b></div>`).join('');
  const e = P.err.slice().sort((a, b) => a - b), m = e.length ? e[e.length >> 1] : 0, ms = Math.round(m * 1000), B = Array(21).fill(0); P.err.forEach(x => B[Math.max(0, Math.min(20, Math.round(x / .0135) + 10))]++); const mx = Math.max(1, ...B);
  $('his').innerHTML = B.map((x, i) => `<i class="${i === 10 ? 'm' : ''}" style="height:${x / mx * 100}%"></i>`).join('');
  $('tt').textContent = e.length < 8 ? L('打到的珠子太少，看不出準不準', 'Too few hits to judge your timing') : Math.abs(ms) < 10 ? L(`時間很準，平均只差 ${Math.abs(ms)} 毫秒`, `Great timing, only ${Math.abs(ms)} ms off`) : L(`你平均${ms > 0 ? '慢' : '快'}了 ${Math.abs(ms)} 毫秒`, `You are ${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'} on average`);
  sug = m; const f = $('fix'); f.hidden = e.length < 8 || Math.abs(ms) < 10; f.disabled = false; f.textContent = L('幫我修正 ', 'Fix it: ') + `${ms > 0 ? '＋' : '−'}${Math.abs(ms)} ` + L('毫秒', 'ms'); if (g0 !== 'C') sfx('r', 0, .9); P = null; show('result');
}
$('fix').onclick = () => { S.adj = clampAdj(S.adj + sug); save(); $('fix').textContent = L('修正好了，再打一次看看', 'Fixed. Play again to check'); $('fix').disabled = true; };
$('again').onclick = () => begin(false); $('back').onclick = () => menu();

/* ---------- 校正 ---------- */
const clampAdj = v => Math.max(-.3, Math.min(.5, v)); let cal = null;
function tick(at, hi) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = hi ? 1560 : 1170; v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(.6, at + .002); v.gain.exponentialRampToValueAtTime(.0001, at + .08); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + .1); return o; }
const N = 14, GAP = .6;
function calStop() { if (cal) { cal.o.forEach(o => { try { o.stop(); } catch (e) { /* 已停 */ } }); clearInterval(cal.iv); clearTimeout(cal.to); } cal = null; $('pad').textContent = L('開始', 'Start'); }
function calStart() {
  audio(); est = null; sync(); const s = ac.currentTime + .7; cal = { s, d: [], o: [...Array(N)].map((_, i) => tick(s + i * GAP, i % 4 === 0)) }; cal.iv = setInterval(sync, 30); $('pad').textContent = L('點', 'Tap'); $('cmsg').textContent = L('聽聲音點，前 3 下是暖身', 'Tap with the sound. The first 3 are warm-up'); $('dots').innerHTML = '<i></i>'.repeat(N);
  cal.to = setTimeout(calEnd, (N * GAP + 1.5) * 1000);
}
function calEnd() {
  const d = cal.d.slice().sort((a, b) => a - b), k = d.length; calStop(); if (k < 7) { $('cmsg').textContent = L('點到的次數太少，再試一次', 'Too few taps. Try again'); return; }
  const m = d[k >> 1], sp = d[Math.floor(k * .8)] - d[Math.floor(k * .2)]; if (sp > .13) { $('cmsg').textContent = L('這次忽快忽慢，抓不準。再試一次，跟著聲音點就好', 'Your taps were uneven. Try again, just follow the sound'); return; }
  S.adj = clampAdj(m - devLat()); save(); cv0(); $('cmsg').textContent = L('校正好了！換耳機或喇叭之後，記得再校正一次', 'All set! Sync again if you switch headphones or speakers');
}
$('pad').addEventListener('pointerdown', e => {
  e.preventDefault(); const p = $('pad'); p.classList.add('hit'); setTimeout(() => p.classList.remove('hit'), 90); if (!cal) return calStart();
  const t = acAt(Math.min(performance.now(), e.timeStamp || performance.now())) - cal.s, best = Math.max(0, Math.min(N - 1, Math.round((t - .12) / GAP))), d = t - best * GAP; if (t < -.2) return; $('dots').children[best].classList.add('on'); if (best >= 3) cal.d.push(d);
});
$('pad').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !cal) calStart(); });
const cv0 = () => { const v = Math.round(S.adj * 1000), t = (v > 0 ? '＋' : v < 0 ? '−' : '') + Math.abs(v) + L(' 毫秒', ' ms'); $('mv').textContent = t; $('calv').textContent = L('目前 ', 'now ') + t; };
$('mm').onclick = () => { S.adj = clampAdj(S.adj - .005); save(); cv0(); }; $('mp').onclick = () => { S.adj = clampAdj(S.adj + .005); save(); cv0(); };
$('cal').onclick = () => { audio(); $('dots').innerHTML = ''; $('cmsg').textContent = L('會聽到「叮、叮、叮」，每聽到一聲就點一下圓圈。只聽聲音點，不用看畫面。', 'You will hear a steady beep. Tap the circle on every beep. Listen only, no need to watch.'); cv0(); show('calib'); }; $('cdone').onclick = () => { calStop(); menu(); };

/* ---------- 選單 ---------- */
function menu() {
  P = null; const x = SL.find(y => y.id === S.song); $('ti').textContent = x.title; $('su').textContent = L(`第 ${SL.indexOf(x) + 1}／${SL.length} 首・${x.sub}`, `${SL.indexOf(x) + 1}/${SL.length} · ${x.sub_en}`) + `・BPM ${x.bpm}`; $('fl').textContent = mmss(x.dur);
  const im = artOf(x); $('who').hidden = !leader(); $('who').textContent = S.who === 'leader' ? L('背景：隊長', 'Art: leader') : L('背景：歌曲', 'Art: song'); $('out').hidden = !HOST; if ($('art').getAttribute('src') !== im) $('art').src = im; for (const k in DN) $('n-' + k).textContent = x.nps[k].toFixed(1) + L(' 顆/秒', ' / sec');
  for (const k of ['diff', 'len']) for (const b of $(k).children) b.setAttribute('aria-pressed', S[k] === b.dataset.v);
  $('sv').textContent = spd(); $('sfn').textContent = SFN[S.snd]; cv0(); const b = best(); $('best').textContent = [HOST ? HOST.leftText() : '', b ? L('最高分 ', 'Best ') + b.toLocaleString() : ''].filter(Boolean).join('・'); show('menu');
}
for (const k of ['diff', 'len']) $(k).onclick = e => { const b = e.target.closest('button'); if (b) { S[k] = b.dataset.v; save(); menu(); } };
$('sm').onclick = () => { S.sp[S.diff] = Math.max(1, spd() - 1); save(); menu(); }; $('sp').onclick = () => { S.sp[S.diff] = Math.min(11, spd() + 1); save(); menu(); };
/* 聲音面板:歌曲 / 打擊音各一條滑桿,拉歌曲時試聽一小段 */
let pre = null; const preStop = () => { if (pre) { try { pre.s.stop(); } catch (e) { /* 已經停了 */ } pre = null; } };
const hitTry = () => { if (S.snd === 'off') return; const g = ac.createGain(); g.gain.value = .75 * vol('vh'); g.connect(ac.destination); sfx('t', ac.currentTime + .05, 1, g); sfx('t', ac.currentTime + .25, 1, g); sfx('f', ac.currentTime + .45, 1, g); };
const sndDraw = () => { for (const k of ['vm', 'vh']) { $(k).value = S[k]; $(k + 'n').textContent = S[k] + '%'; } $('sfm').innerHTML = Object.keys(SFN).map(k => `<button data-v="${k}" aria-pressed="${S.snd === k}">${SFN[k]}</button>`).join(''); };
$('sfb').onclick = () => { audio(); sndDraw(); $('snd').classList.add('on'); };
$('sfm').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.snd = b.dataset.v; save(); sndDraw(); hitTry(); };
$('vm').oninput = () => { S.vm = +$('vm').value; $('vmn').textContent = S.vm + '%'; if (!buf) return; if (!pre) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf; s.connect(v).connect(ac.destination); s.start(0, Math.min(30, buf.duration / 3), 6); s.onended = () => { if (pre && pre.s === s) pre = null; }; pre = { s, v }; } pre.v.gain.value = SONG * vol('vm'); };
$('vh').oninput = () => { S.vh = +$('vh').value; $('vhn').textContent = S.vh + '%'; }; $('vh').onchange = () => { save(); hitTry(); }; $('vm').onchange = save;
$('sndok').onclick = () => { preStop(); save(); $('snd').classList.remove('on'); menu(); };
$('who').onclick = () => { S.who = S.who === 'leader' ? 'song' : 'leader'; save(); menu(); }; $('out').onclick = () => HOST && HOST.close();
$('go').onclick = () => buf ? begin(false) : load(); $('ls').onclick = songList; $('lc').onclick = () => menu(); $('pv').onclick = () => pick(-1); $('nx').onclick = () => pick(1);
/* 在角色圖上左右滑也能換歌 */
{ let x0 = null; $('menu').addEventListener('pointerdown', e => { x0 = e.target.closest('.box,button,.ov') ? null : e.clientX; }); $('menu').addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) pick(e.clientX < x0 ? 1 : -1); x0 = null; }); $('menu').style.touchAction = 'pan-y'; } $('demo').onclick = () => { if (buf) begin(true); }; $('ps').onclick = pause; $('res').onclick = resume;
$('rst').onclick = () => { const a = P.auto; P = null; begin(a); }; $('quit').onclick = menu;
fetch('songs.json' + VER).then(q => q.json()).then(l => { SL = l; if (!SL.some(x => x.id === S.song)) S.song = SL[0].id; menu(); load(); }).catch(() => { $('go').textContent = L('載入失敗，請重新開啟', 'Load failed. Please reopen'); });
/* 主遊戲的返回鍵:遊玩中 → 暫停;結算 / 校正 → 選單;選單 → 交給主遊戲關閉(回傳 false) */
function back() {
  if ($('snd').classList.contains('on')) { $('sndok').onclick(); return true; }
  if ($('play').classList.contains('on')) { if (P && !P.paused) pause(); else menu(); return true; }
  if ($('menu').classList.contains('on')) return false;
  calStop(); menu(); return true;
}
window.__rh = { get P() { return P; }, get C() { return C; }, get buf() { return buf; }, T: ms => T(ms), S, result, back, stopAll() { preStop(); if (P) { stop(); P = null; } calStop(); if (ac) ac.close(); }, sounds: () => { audio(); return sounds(); } };   // 測試用
}
