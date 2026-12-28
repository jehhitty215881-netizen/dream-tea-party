/* 夢境茶會 — 看得懂、打得過(DC.First)2026-12-28
 * ① 新存檔(S.nb = 1)前幾關把畫面變簡單:過第 3 關才開放其他玩法,過第 10 關才出現流派和茶牌。舊存檔沒有 nb,完全不變。
 * ② 盤面玩法第一次進去:手指示範 → 玩家真的消掉一次 → 放一次大招(不蓋住盤面,也不擋操作)。旗標沿用 save.tut 的 puzzle / chain / tap。
 * ③ 停 5 秒沒動:可以消的珠子發亮、好了的大招會提醒。設定頁可以開關(S.idle;新存檔預設開,舊存檔預設關)。
 * ④ 輸了的結算:直接寫出差在哪,附一鍵解法(所有玩家)。
 * 只在外面包一層 Game.finish / PuzzleUI.start / Puzzle 的出手方法,核心引擎沒有改。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D || !D.Game) return;
  const G = D.Game, S = () => G.s, L = (zh, en) => (D.L ? D.L(zh, en) : zh), MODES = ['puzzle', 'auto', 'chain', 'tap'];
  const MODES_AT = 3, STYLE_AT = 10, IDLE_MS = 5000;
  const best = () => Math.max(...MODES.map(m => ((S().prog[m] || {}).cleared | 0))), nb = () => S().nb === 1;
  const F = D.First = {
    MODES_AT, STYLE_AT, best, nb,
    hide: () => nb() && best() < STYLE_AT,                          // 流派、茶牌先不出現
    locked: m => nb() && m !== 'tap' && best() < MODES_AT,          // 其他玩法先鎖著
    idleOn: () => { const s = S(); return s.idle === undefined ? s.nb !== undefined : !!s.idle; },
    sync() { D.STYLE_HIDE = F.hide(); }
  };
  for (const k of ['load', 'reset', 'restart', 'importCode']) if (typeof G[k] === 'function') { const f = G[k]; G[k] = function () { const r = f.apply(this, arguments); if (r && r.then) r.then(F.sync, () => {}); else F.sync(); return r; }; }
  const fin0 = G.finish;
  G.finish = function () {
    const was = best(), on = nb(), r = fin0.apply(this, arguments), now = best();
    if (on && now > was) { if (was < MODES_AT && now >= MODES_AT) r.unlock = 'modes'; if (now >= STYLE_AT) { r.unlock = 'style'; S().nb = 0; S().nbs = 1; G.save(); } }
    F.sync(); return r;
  };
  F.sync();

  /* ---------- 輸了:差在哪、怎麼辦 ---------- */
  const heals = (id, m) => { const c = D.charById[id]; if (!c) return false; if (m !== 'auto') return ((D.PZ.SK[id] || {}).fx || []).some(f => f.k === 'heal' || f.k === 'regen'); return c.kind === '治療' || /"k":"heal"|"t":"hot"/.test(JSON.stringify([c.onStart, c.skill, c.ult])); };
  const lvs = () => S().team.map(id => (G.owned(id) || { lv: 1 }).lv), avg = () => { const a = lvs(); return a.reduce((x, y) => x + y, 0) / a.length; };
  const canUp = () => { let g = S().gold, n = 0; const t = S().team.map(id => G.owned(id)).filter(Boolean).map(o => ({ lv: o.lv, cap: D.lvCap(o.bt) })); for (; n < 400; n++) { const x = t.filter(o => o.lv < o.cap).sort((a, b) => a.lv - b.lv)[0]; if (!x) break; const c = D.CFG.lvCost(x.lv); if (g < c) break; g -= c; x.lv++; } return n; };
  const gearPlan = m => { const V = D.EquipV2Draft; if (!V || !S().gear || !(S().gear.version >= V.version)) return null; try { const r = V.optimizeTeam(S(), S().team.filter(id => G.owned(id)), { mode: m, preference: 'balanced', allowTakeFromOthers: false }); return r.ok && r.changes.length ? r : null; } catch (e) { return null; } };
  const empty = () => { const eq = (S().gear || {}); return S().team.reduce((a, id) => { const b = eq.equipped && eq.equipped[id]; return a + (b && Object.values(b).some(Boolean) ? 1 : 0); }, 0) === 0; };
  const name = id => D.L ? (D.lang === 'en' && D.EN && D.EN.exact[D.charById[id].name]) || D.charById[id].name : D.charById[id].name;
  const TIP = {
    tap: ['一次點 4 顆以上，連擊才不會斷，傷害會越來越高。', 'Tap groups of 4 or more to keep your combo, and your damage, climbing.'],
    puzzle: ['一手多排幾組。每多 1 連擊，全隊傷害 +25%。', 'Line up several groups in one move: each extra combo adds 25% damage.'],
    chain: ['時間內多連幾條，線連長一點，最後一擊會更痛。', 'Draw more and longer chains before time runs out for a stronger hit.'],
    auto: ['敵人放技能前先放大招，常常可以少挨一下。', 'Use an ultimate before the enemy acts to take fewer hits.']
  };
  let last = null;
  function items() {
    const { m, stage, B } = last, o = [], ev = stage.ev, need = ev ? 0 : (D.recShow || D.recLv)(stage.n), a = avg(), up = canUp(), gap = Math.ceil(need - a);
    if (gap >= 1) o.push({ ic: '⬆️', t: L(`等級差 ${gap} 級`, `${gap} level${gap > 1 ? 's' : ''} short`), x: L(`這關建議 Lv.${need}，你的隊伍平均 Lv.${Math.floor(a)}。`, `This stage suggests Lv.${need}; your team averages Lv.${Math.floor(a)}.`) + (up ? '' : L('金幣不夠，重打前面的關卡可以賺。', ' Replay earlier stages to earn gold.')), act: up ? 'lv' : '', b: L(`一鍵升級 +${up}`, `Level up +${up}`) });
    if (S().team.length < D.CFG.teamSize && G.ownedList().length > S().team.length) o.push({ ic: '👥', t: L('隊伍沒有滿', 'Your team has an empty slot'), x: L(`現在只有 ${S().team.length} 位上場，最多可以 ${D.CFG.teamSize} 位。`, `${S().team.length} of ${D.CFG.teamSize} members are in.`), act: 'fill', b: L('自動補滿', 'Fill the team') });
    else if (!S().team.some(id => heals(id, m))) { const h = G.ownedList().map(c => c.id).filter(id => !S().team.includes(id) && heals(id, m)).sort((x, y) => G.power(y) - G.power(x))[0]; if (h) o.push({ ic: '💗', t: L('隊伍沒有人補血', 'Nobody on your team heals'), x: L(`${name(h)} 會補血，換上去比較撐得住。`, `${name(h)} can heal and will keep you alive longer.`), act: 'heal', id: h, b: L('換上去', 'Swap in') }); }
    const gp = gearPlan(m); if (gp && empty()) o.push({ ic: '🎒', t: L('裝備還沒穿', 'Your gear is not equipped'), x: L(`背包裡有 ${gp.changes.length} 件可以直接穿上。`, `${gp.changes.length} piece${gp.changes.length > 1 ? 's' : ''} in your bag can go on right now.`), act: 'gear', b: L('全部穿上', 'Equip all') });
    const sh = m !== 'auto' && B && (B.enemies || []).find(e => e.alive && e.shield && !(e.shield.k === 'orb' && e.shield.left <= 0)); if (sh) o.push({ ic: '🛡', t: L('敵人的盾沒有打破', "The enemy's shield held"), x: D.PZ.describeShield(sh.shield, true) });
    if (gap < 1 && up >= 4) o.push({ ic: '⬆️', t: L('金幣還夠升級', 'You can still level up'), x: L('等級再高一點會輕鬆很多。', 'A few more levels make this much easier.'), act: 'lv', b: L(`一鍵升級 +${up}`, `Level up +${up}`) });
    if (o.length < 2) { const e = (B && B.enemies || []).filter(x => x.maxHp), hp = e.length ? Math.ceil(e.reduce((x, y) => x + Math.max(0, y.hp), 0) / e.reduce((x, y) => x + y.maxHp, 0) * 100) : 100; o.push({ ic: '💡', t: hp <= 30 && B && B.waveIdx >= B.waves.length - 1 ? L(`差一點！敵人只剩 ${hp}% 血`, `So close! ${hp}% HP left`) : L('下次試試', 'Next time'), x: L(TIP[m][0], TIP[m][1]) }); }
    return o.slice(0, 3);
  }
  const loseIn = done => `<h4>${L('怎麼打得過？', 'How to win')}</h4>` + (done ? `<p class="ok">✓ ${done}</p>` : '') + items().map(i => `<div class="nb-i"><i>${i.ic}</i><div><b>${i.t}</b><p>${i.x}</p></div>${i.act ? `<button class="btn gold sm" data-act="nbfix" data-k="${i.act}"${i.id ? ` data-id="${i.id}"` : ''}>${i.b}</button>` : ''}</div>`).join('');
  /* 結算畫面多一塊:贏 → 剛開放的東西;輸 → 診斷。m = puzzle / auto / chain / tap(轉珠會傳 drag 進來) */
  F.resultHTML = (m, stage, win, r, B) => {
    if (stage.ev && stage.ev.wb) return '';
    if (win) return r.unlock === 'modes' ? `<div class="nb-open"><b>🎉 ${L('開放了另外三種玩法', 'Three more modes unlocked')}</b><p>${L('轉珠、連線、自動。下次按「出戰」就能選，每種都從第 1 關開始，首通獎勵也分開拿。', 'Puzzle, Chain and Auto. Pick one next time you press Battle; each starts at stage 1 with its own rewards.')}</p></div>` : r.unlock === 'style' ? `<div class="nb-open"><b>🎉 ${L('流派開放了', 'Playstyles unlocked')}</b><p>${L('同一個流派放 3 位角色，就會多一種特別效果。編隊頁可以看。', 'Three members of one playstyle give your team a special effect. See the Team page.')}</p></div>` : '';
    last = { m: m === 'drag' ? 'puzzle' : m, stage, B }; return `<div class="nb-lose">${loseIn()}</div>`;
  };

  const UI = D.UI; if (!UI || !UI.ACT || typeof document === 'undefined') return;
  const $ = (s, r) => (r || document).querySelector(s);
  UI.ACT.nbfix = (d, el) => {
    if (!last) return; let msg = '';
    if (d.k === 'lv') { const n = G.levelUpTeam(); if (n) { D.sfx && D.sfx('levelup'); msg = L(`全隊共升了 ${n} 級，現在平均 Lv.${Math.floor(avg())}`, `+${n} levels. Average is now Lv.${Math.floor(avg())}`); } }
    else if (d.k === 'fill') { for (const c of G.ownedList().sort((a, b) => G.power(b.id) - G.power(a.id))) { if (S().team.length >= D.CFG.teamSize) break; if (!G.inTeam(c.id)) S().team.push(c.id); } G.save(); msg = L('隊伍補滿了', 'Team filled'); }
    else if (d.k === 'heal' && G.owned(d.id) && !G.inTeam(d.id)) { const t = S().team; let k = t.length - 1; for (let i = 1; i < t.length; i++) if (G.power(t[i]) < G.power(t[k])) k = i; const out = t[k]; t[k] = d.id; G.save(); msg = L(`${name(d.id)} 上場，${name(out)} 休息`, `${name(d.id)} is in, ${name(out)} is resting`); }
    else if (d.k === 'gear') { const r = gearPlan(last.m); if (r) { S().gear = r.save.gear; G.save(); D.sfx && D.sfx('buff'); msg = L(`穿上 ${r.changes.length} 件裝備`, `${r.changes.length} pieces equipped`); } }
    const box = el.closest('.nb-lose'); if (box) box.innerHTML = loseIn(msg); if (UI.updateRes) UI.updateRes();
  };

  /* ---------- 第一次進遊戲:先打一場 ---------- */
  const firstFight = () => { S().mode = 'tap'; G.prog('tap').sel = 1; G.save(); D.PuzzleUI.start(1, null, 'tap'); };
  F.fight = () => { if (nb() && best() === 0) { firstFight(); return true; } return false; };
  /* 首頁:還沒打過 → 歡迎;打贏第一場 → 原本的首頁導覽;過第 10 關 → 流派介紹。有處理就回傳 true */
  F.home = () => {
    if (nb() && !best()) { if (!G.tutSeen('hello')) { G.tutDone('hello'); UI.dialog(L('歡迎來到夢境茶會', 'Welcome to Dream Tea Party'), L('先打一場試試看，1 分鐘就會了。<br>我會在旁邊告訴你點哪裡。', 'Try one battle first. It takes a minute,<br>and we will show you where to tap.'), [{ t: L('先逛逛', 'Look around') }, { t: L('開始第一場', 'Start'), cls: 'primary', fn: () => setTimeout(firstFight, 60) }]); } return true; }
    if (S().nbs) { S().nbs = 0; G.save(); UI.dialog(L('流派開放了', 'Playstyles unlocked'), L('同一個流派的角色放 3 位，全隊會多一種效果。<br>例如「持續傷害」會讓敵人身上的傷害蔓延。<br>不用急著換隊，想研究再看就好。', 'Put three members of one playstyle on your team for an extra effect.<br>No rush: look into it whenever you like.'), [{ t: L('知道了', 'OK') }, { t: L('看看流派', 'Show me'), cls: 'primary', fn: () => setTimeout(() => UI.ACT.styleinfo && UI.ACT.styleinfo({}), 60) }]); return true; }
    return false;
  };

  /* ---------- 盤面:找一手可以消的 ---------- */
  const near = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const okT = (P, r, c) => { const v = (P.board[r] || [])[c], t = v & 7; return v == null || v & 32 || t === D.PZ.POISON || P.banned().has(t) ? -1 : t; };
  const mine = (P, t) => P.units.some(u => u.orb === t) ? 1.5 : t === D.PZ.HEART && P.hp > P.maxHp * 0.7 ? -1.5 : 0;   // 先示範會攻擊的顏色;血還很多就不提示愛心
  function findMove(P, st) {
    const { ROWS, COLS } = D.PZ; let bestM = null; const put = (cells, t, sc) => { if (!bestM || sc > bestM.sc) bestM = { cells, t, sc }; };
    if (st === 'tap') { const seen = new Set(); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (seen.has(r * COLS + c)) continue; const g = D.PZ.tapGroup(P.board, r, c, P.banned()); if (!g || g.length < 3) continue; g.forEach(([y, x]) => seen.add(y * COLS + x)); const t = P.board[r][c] & 7; put(g, t, Math.min(g.length, 7) + mine(P, t) * 4); } if (bestM) { const cx = bestM.cells.reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]).map(v => v / bestM.cells.length); bestM.at = bestM.cells.slice().sort((a, b) => Math.hypot(a[0] - cx[0], a[1] - cx[1]) - Math.hypot(b[0] - cx[0], b[1] - cx[1]))[0]; } return bestM; }
    if (st === 'chain') { const go = (path, t) => { if (path.length >= 3) put(path.slice(), t, path.length + mine(P, t) * 2.5); if (path.length >= 5) return; const [r, c] = path[path.length - 1]; for (const [a, b] of near) { const y = r + a, x = c + b; if (okT(P, y, x) !== t || path.some(q => q[0] === y && q[1] === x)) continue; path.push([y, x]); go(path, t); path.pop(); } }; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const t = okT(P, r, c); if (t >= 0) go([[r, c]], t); } return bestM; }
    /* 轉珠:走 1~3 格就能湊成一直線的最短路(more = 湊成的那一排,一起發亮) */
    const lines = b => { let sc = 0, hit = null; const chk = q => { const t = b[q[0][0]][q[0][1]] & 7; if (t !== D.PZ.POISON && !P.banned().has(t) && q.every(([y, x]) => (b[y][x] & 7) === t)) { sc += 4 + mine(P, t) * 3; hit = (hit || []).concat(q); } }; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (c + 2 < COLS) chk([[r, c], [r, c + 1], [r, c + 2]]); if (r + 2 < ROWS) chk([[r, c], [r + 1, c], [r + 2, c]]); } return { sc, hit }; };
    const b = P.board.map(r => r.slice()), walk = (path, max) => { const [r, c] = path[path.length - 1]; if (path.length > 1) { const x = lines(b); if (x.sc) { const old = bestM; put(path.slice(), 0, x.sc - path.length * 20); if (bestM !== old) bestM.more = x.hit; } } if (path.length > max) return; for (const [a, d] of near.slice(0, 4)) { const y = r + a, x = c + d; if (y < 0 || x < 0 || y >= ROWS || x >= COLS || b[y][x] & 32 || path.some(q => q[0] === y && q[1] === x)) continue; [b[r][c], b[y][x]] = [b[y][x], b[r][c]]; path.push([y, x]); walk(path, max); path.pop(); [b[r][c], b[y][x]] = [b[y][x], b[r][c]]; } };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!(b[r][c] & 32)) walk([[r, c]], 3); return bestM;
  }
  F.findMove = findMove;

  /* ---------- 手指、發亮、說明條 ---------- */
  const T = () => D.PuzzleUI._test, scr = () => $('#s-puzzle');
  let hand = null, handAn = null, tip = null, key = '', mv = null, mvK = '';
  function wipe() { key = ''; if (handAn) { handAn.cancel(); handAn = null; } if (hand) { hand.remove(); hand = null; } document.querySelectorAll('.nb-on,.nb-card').forEach(e => e.classList.remove('nb-on', 'nb-card')); const b = $('#pz-board'); if (b) b.classList.remove('nb-dim'); const l = $('.nb-path'); if (l) l.remove(); }
  function pos(el, fx, fy) { const a = scr().getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - a.left + r.width * fx, r.top - a.top + r.height * fy]; }
  function showHand(pts) {
    hand = document.createElement('div'); hand.className = 'nb-hand'; hand.innerHTML = '<i></i><b>👆</b>'; scr().appendChild(hand);
    hand.style.left = pts[0][0] + 'px'; hand.style.top = pts[0][1] + 'px'; if (pts.length < 2 || !hand.animate) { hand.classList.add('tap'); return; }
    const k = pts.map(p => ({ left: p[0] + 'px', top: p[1] + 'px', opacity: 1 })); k.unshift(Object.assign({}, k[0])); k.push(Object.assign({}, k[k.length - 1])); k.push(Object.assign({}, k[k.length - 1], { opacity: 0 })); handAn = hand.animate(k, { duration: 650 + pts.length * 330, iterations: Infinity, easing: 'linear' });
  }
  function mark(P, st, dim) {
    const bk = st + P.board.join('|') + [...P.banned()]; if (bk !== mvK) { mvK = bk; mv = findMove(P, st); }   // 盤面沒變就不用重找
    const m = mv, b = $('#pz-board'); if (!m || !b) return; const k = JSON.stringify([m.cells, dim]); if (k === key) return; wipe(); key = k;
    const g = T().grid; m.cells.concat(m.more || []).forEach(([r, c]) => g[r][c] && g[r][c].classList.add('nb-on')); if (dim) b.classList.add('nb-dim');
    const at = ([r, c]) => pos(b, (c + 0.5) / D.PZ.COLS, (r + 0.5) / D.PZ.ROWS); showHand(st === 'tap' ? [at(m.at)] : m.cells.map(at));
    if (st !== 'tap') { const w = $('.pz-boardwrap'), s = document.createElement('div'); s.className = 'nb-path'; s.innerHTML = `<svg viewBox="0 0 600 500" preserveAspectRatio="none"><polyline points="${m.cells.map(([r, c]) => `${c * 100 + 50},${r * 100 + 50}`).join(' ')}"/></svg>`; w.appendChild(s); }
  }
  function markCard(i) { const k = 'u' + i; if (k === key) return; wipe(); key = k; const c = $(`#pz-team [data-u="${i}"]`); if (!c) return; c.classList.add('nb-card'); showHand([pos(c, 0.5, 0.55)]); }
  function say(n, t, x, skip) { const s = scr(), b = $('#pz-board'); if (!s || !b) return; if (!tip) { tip = document.createElement('div'); tip.className = 'nb-tip'; s.appendChild(tip); }
    const M = D.MASCOTS && D.MASCOTS[style === 'drag' ? 'tap' : style]; tip.innerHTML = `${M ? `<i style="background-image:url('${M.face}')"></i>` : ''}<div>${t ? `<b>${n ? `<em>${n}</em>` : ''}${t}</b>` : ''}<p>${x}</p></div>${skip ? `<button data-act="nbskip">${L('略過', 'Skip')}</button>` : ''}`;
    tip.style.bottom = Math.round(s.getBoundingClientRect().bottom - b.getBoundingClientRect().top + 8) + 'px'; }
  function hush() { if (tip) { tip.remove(); tip = null; } }

  /* ---------- 手把手教學 ---------- */
  const TX = {
    tap: [[['點一下發亮的珠子', 'Tap the glowing orbs'], ['同顏色 3 顆以上連在一起，點一下就會消掉。', 'Three or more of one color in a group clear with one tap.']], [['很好！再點一次', 'Nice! Tap again'], ['消什麼顏色，同色的角色就攻擊。粉色愛心是補血。', 'Characters of that color attack. Pink hearts heal.']]],
    drag: [[['按住珠子，跟著手指滑', 'Hold an orb and follow the finger'], ['滑到定位再放開，同色 3 顆排成一直線就會消掉。', 'Let go at the end: three of a color in a line will clear.']], [['很好！再轉一次', 'Nice! One more'], ['消什麼顏色，那個顏色的角色就會攻擊。一手消越多組越痛。', 'Characters of that color attack. More groups in one move hit harder.']]],
    chain: [[['按住珠子，一筆連起來', 'Hold and draw a line'], ['滑過 3 顆以上同色的珠子再放開，斜的也可以連。', 'Slide over three or more of one color, then let go. Diagonals count.']], [['很好！繼續連', 'Nice! Keep going'], ['時間內可以一直連，時間到全隊才一起攻擊。', 'Keep drawing until time runs out, then the whole team attacks.']]]
  };
  const ULT = [['角色亮起來了！', 'A character is glowing!'], ['點他放大招，不會用掉次數。', 'Tap to use the ultimate. It costs no turn.']];
  const END = [['就是這樣！', "That's it!"], ['打倒全部敵人就過關。敵人左上角的數字變成 0，就會攻擊你。', 'Beat every enemy to win. When the number on an enemy hits 0, it attacks.']];
  const TIPS = {
    tap: [['一次點 4 顆以上，連擊會往上加，越後面越痛。', 'Tap 4 or more at once to raise your combo and hit harder.'], ['連擊到 8 會進入 FEVER，2 回合內傷害 ×1.5。', 'At 8 combo you enter FEVER: 1.5× damage for 2 turns.'], ['長按角色看技能。點敵人可以換攻擊目標。', 'Hold a character to read their skill. Tap an enemy to target it.']],
    drag: [['珠子可以一路拖著走，多排幾組再放開。', 'Keep dragging to line up several groups before letting go.'], ['長按角色看技能。點敵人可以換攻擊目標。', 'Hold a character to read their skill. Tap an enemy to target it.']],
    chain: [['線連越長，那個顏色的角色越痛。', 'Longer lines make that color hit harder.'], ['連錯了可以往回滑，取消最後一顆。', 'Slide back to undo the last orb.']]
  };
  let style = 'tap', co = null, timer = 0, lastAct = 0, endT = 0;
  const tutKey = st => (st === 'drag' ? 'puzzle' : st), L2 = a => L(a[0], a[1]);
  F.coaching = st => !G.tutSeen(tutKey(st));
  function coachStart(st) {
    const P = T().P; if (!P || co) return; co = { P, st, i: 0, ult: !G.tutSeen('ult') };
    const hook = (k, ev) => { const f = P[k]; if (typeof f !== 'function') return; P[k] = function () { const r = f.apply(this, arguments); if (co && co.P === P && r && r.length && (ev === 'ult' || r.some(e => e.t === 'round'))) step(ev); return r; }; };
    hook({ tap: 'tap', drag: 'move', chain: 'chain' }[st], 'play'); hook('cast', 'ult');
  }
  function step(ev) {
    if (ev === 'ult') { G.tutDone('ult'); co.ult = false; if (co.i >= 2) return coachEnd(true); return; }
    co.i++; hush(); wipe(); if (co.i === 2) { if (!co.ult) return coachEnd(true); const u = co.P.units.find(x => D.charById[x.id] && /主C|副C/.test(D.charById[x.id].role)) || co.P.units[0]; if (u) u.cd = 0; co.u = u.idx; }   // 第一次教大招:送一位主攻角色的大招
  }
  function coachEnd(ok) { G.tutDone(tutKey(co.st)); co = null; wipe(); hush(); if (ok) flashTip(0, L2(END[0]), L2(END[1]), 6500); }
  function flashTip(n, t, x, ms) { setTimeout(() => { if (UI.cur !== 'puzzle' || co) return; say(n, t, x); clearTimeout(endT); endT = setTimeout(() => { if (!co) hush(); }, ms); }, ok0()); }
  const ok0 = () => 350;
  UI.ACT.nbskip = () => { if (co) coachEnd(false); };
  function tick() {
    const t = T(), P = t.P; if (UI.cur !== 'puzzle' || !P) return; const now = Date.now();
    if (co && (co.P !== P || P.result)) { if (co.P === P && co.i >= 1) G.tutDone(tutKey(co.st)); co = null; wipe(); hush(); }
    if (UI.stack.length || t.busy || P.result || document.querySelector('.orb.held,.orb.chained')) { lastAct = now; if (key) wipe(); if (P.result) hush(); return; }
    if (co) {
      const x = TX[co.st][co.i], tot = co.ult || co.u != null ? 3 : 2;
      if (x) { mark(P, co.st, true); if (!tip) say(`${co.i + 1}/${tot}`, L2(x[0]), L2(x[1]), true); }
      else if (P.canCast(co.u)) { const c = $(`#pz-team [data-u="${co.u}"]`); if (c && !c.classList.contains('ready') && t.sync) t.sync(); markCard(co.u); if (!tip) say('3/3', L2(ULT[0]), L2(ULT[1]), true); }
      else coachEnd(true);
      return;
    }
    if (!F.idleOn() || now - lastAct < IDLE_MS) return;
    const u = P.units.find(q => P.canCast(q.idx)); if (u && Math.floor((now - lastAct) / IDLE_MS) % 2) markCard(u.idx); else mark(P, style, false);   // 有大招可以放時,珠子和大招輪流提醒
  }
  document.addEventListener('pointerdown', e => { lastAct = Date.now(); if (!co && e.target.closest && e.target.closest('#s-puzzle')) { wipe(); } }, true);
  /* 教學的第一手一定要看得到攻擊:開場盤面裡示範的那組不是隊員的顏色,就重新發一盤(最多 12 次) */
  const colorOf = (P, m) => { if (!m) return -1; const b = P.board.map(x => x.slice()), q = m.more || m.cells; if (m.more) for (let i = 1; i < m.cells.length; i++) { const [r, c] = m.cells[i - 1], [y, x] = m.cells[i]; [b[r][c], b[y][x]] = [b[y][x], b[r][c]]; } return b[q[0][0]][q[0][1]] & 7; };
  const mk0 = G.makePuzzle; G.makePuzzle = function (n, ev, st) { let r = mk0.apply(this, arguments); const s = st || 'drag'; for (let k = 0; !ev && k < 12 && F.coaching(s) && mine(r.battle, colorOf(r.battle, findMove(r.battle, s))) < 1; k++) r = mk0.apply(this, arguments); return r; };
  const PU = D.PuzzleUI, st0 = PU.start, sp0 = PU.stop;
  PU.start = function (n, ev, st) {
    co = null; wipe(); hush(); clearTimeout(endT); const r = st0.apply(this, arguments); style = (scr() && scr().dataset.style) || 'tap'; lastAct = Date.now() + 1500; clearInterval(timer); timer = setInterval(tick, 200);
    if (S().nb !== undefined && !F.coaching(style)) { const a = TIPS[style], i = a.findIndex((x, k) => !G.tutSeen(`tip_${style}_${k}`)); if (i >= 0) { G.tutDone(`tip_${style}_${i}`); setTimeout(() => flashTip(0, '', L2(a[i]), 5200), 1300); } }
    return r;
  };
  PU.stop = function () { clearInterval(timer); co = null; wipe(); hush(); return sp0.apply(this, arguments); };
  /* 原本的文字教學(轉珠 / 連線 / 點消)改成手把手 */
  if (D.Tut) { const run0 = D.Tut.run; D.Tut.run = function (k, opt) { if (k !== 'puzzle' && k !== 'chain' && k !== 'tap') return run0(k, opt); if (G.tutSeen(k)) return false; coachStart(k === 'puzzle' ? 'drag' : k); return true; }; }
  UI.ACT.swidle = (d, el) => { S().idle = F.idleOn() ? 0 : 1; G.save(); el.classList.toggle('on', F.idleOn()); };
  F.settingHTML = () => `<div class="set-row"><span>${L('戰鬥提示', 'Battle hints')}<br><small class="sub">${L('停 5 秒沒動,可以消的珠子會發亮', 'Orbs you can clear glow after 5 idle seconds')}</small></span><div class="sw ${F.idleOn() ? 'on' : ''}" data-act="swidle"></div></div>`;

  const css = document.createElement('style'); css.textContent = `
  #s-puzzle .nb-tip{position:absolute;left:10px;right:10px;z-index:30;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:linear-gradient(160deg,#fbf8ff,#e4dcf6);color:#35235a;box-shadow:0 0 0 1px #fff,0 8px 22px #0f0724b0;pointer-events:none;animation:nbin .25s ease-out}
  #s-puzzle .nb-tip>i{flex:none;width:40px;height:40px;border-radius:50%;background:#fff center/cover no-repeat;box-shadow:0 0 0 1px #b9a9dd}
  #s-puzzle .nb-tip>div{flex:1;min-width:0}#s-puzzle .nb-tip b{display:block;font-size:16px;line-height:1.35;color:#35235a}#s-puzzle .nb-tip p{margin:2px 0 0;font-size:14px;line-height:1.45;color:#4a3873}
  #s-puzzle .nb-tip em{margin-right:7px;padding:1px 7px;border-radius:9px;background:#5a3f94;color:#fff;font-style:normal;font-size:12px}
  #s-puzzle .nb-tip button{flex:none;align-self:stretch;min-width:48px;min-height:44px;padding:0 6px;border:0!important;border-left:1px solid #c9bce6!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:#5a3f94!important;font-size:13px;pointer-events:auto}
  #s-puzzle .nb-hand{position:absolute;z-index:29;width:0;height:0;pointer-events:none}#s-puzzle .nb-hand b{position:absolute;left:-15px;top:-4px;font-size:36px;line-height:1;filter:drop-shadow(0 2px 4px #000a)}
  #s-puzzle .nb-hand i{position:absolute;left:-23px;top:-23px;width:46px;height:46px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 12px #fff;animation:nbring 1s ease-out infinite}#s-puzzle .nb-hand.tap b{animation:nbtap 1s ease-in-out infinite}
  #s-puzzle .pz-board.nb-dim .orb:not(.nb-on){opacity:.32}#s-puzzle .orb.nb-on>i{animation:nbglow .9s ease-in-out infinite alternate}
  #s-puzzle .pc.nb-card{outline:3px solid #fff;outline-offset:2px;animation:nbcard .8s ease-in-out infinite alternate}
  #s-puzzle .nb-path{position:absolute;inset:0;z-index:4;pointer-events:none}#s-puzzle .nb-path svg{width:100%;height:100%}#s-puzzle .nb-path polyline{fill:none;stroke:#fff;stroke-width:9;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:2 20;opacity:.9}
  @keyframes nbin{from{opacity:0;transform:translateY(8px)}}@keyframes nbtap{50%{transform:translateY(9px) scale(.9)}}@keyframes nbring{from{transform:scale(.45);opacity:1}to{transform:scale(1.15);opacity:0}}
  @keyframes nbglow{from{filter:brightness(1)}to{filter:brightness(1.35) drop-shadow(0 0 7px #fff)}}@keyframes nbcard{to{box-shadow:0 0 20px #fff}}
  .result .nb-lose,.result .nb-open{width:100%;box-sizing:border-box;margin:10px 0 4px;padding:10px 12px;border-radius:14px;background:rgba(16,8,38,.62);text-align:left}
  .result .nb-lose h4{margin:0 0 4px;font-size:15px;color:#fff0ca!important}.result .nb-lose .ok{margin:0 0 6px;font-size:14px;color:#b9f5d2!important;font-weight:700}
  .result .nb-i{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #ffffff2e}.result .nb-i>i{flex:none;font-style:normal;font-size:20px}.result .nb-i>div{flex:1;min-width:0}
  .result .nb-i b,.result .nb-open b{display:block;font-size:14.5px;color:#fff!important}.result .nb-i p,.result .nb-open p{margin:1px 0 0!important;font-size:13px;line-height:1.45;color:#e6dcfa!important}.result .nb-i .btn{flex:none;min-height:44px;max-width:112px;white-space:normal;line-height:1.2}
  .fight-picker .fp-mode.lock{opacity:.55}
  @media(prefers-reduced-motion:reduce){#s-puzzle .nb-hand *,#s-puzzle .orb.nb-on>i,#s-puzzle .pc.nb-card{animation:none}}`; document.head.appendChild(css);
})();
