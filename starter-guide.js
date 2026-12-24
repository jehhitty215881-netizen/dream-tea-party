/* 夢境茶會 — 新手任務(DC.Start)2026-12-24
 * 12 個步驟,把召喚、四種玩法、元素、裝備、流派、茶牌、隊伍存檔、每週首領各帶一次。不用照順序,做到就能領,領完有大獎。
 * 進度全部從現有存檔判斷(老玩家做過的直接可以領),只有「賭一次茶牌」要另外記:存檔 S.gd = { c: { 步驟: 1 }, f: { luck: 1 }, all: 0/1 }。
 * 畫面:任務頁「新手」分頁(index.html 的 TABS),首頁一條提示(任一模式打到第 100 關後就不再顯示)。全部領完後分頁也會收起來。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D || !D.Game) return;
  const G = () => D.Game, L = (zh, en) => (D.L ? D.L(zh, en) : zh), S = () => G().s, MODES = ['puzzle', 'auto', 'chain', 'tap'];
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), cl = m => ((S().prog[m] || {}).cleared | 0), best = () => Math.max(...MODES.map(cl));
  const act = (k, d) => () => { const A = D.UI.ACT[k]; if (A) A(d || {}); }, go = k => () => D.UI.go(k);
  const STEPS = [
    { id: 'pull', ic: '✨', t: ['召喚一次角色', 'Summon once'], h: ['到「召喚」頁，每天還有一次免費單抽。', 'Open Summon. You also get one free pull a day.'], v: () => Math.min(1, (S().stats.pulls | 0)), rw: { gems: 30 }, go: go('summon') },
    { id: 's1', ic: '⚔️', t: ['通過第 1 關', 'Clear stage 1'], h: ['首頁按「出戰」，挑一種玩法。', 'Press Battle on Home and pick a mode.'], v: () => Math.min(1, best()), rw: { gold: 1000 }, go: act('fight') },
    { id: 'lv', ic: '⬆️', t: ['把一位角色升到 Lv.5', 'Raise a character to Lv.5'], h: ['編隊頁按「全隊升級」最快。', 'Level up team on the Team page is the fastest way.'], g: 5, v: () => Math.min(5, Math.max(1, ...Object.values(S().owned).map(o => o.lv | 0))), rw: { gold: 1500 }, go: go('team') },
    { id: 's5', ic: '👿', t: ['打倒第一隻首領（第 5 關）', 'Beat the first boss (stage 5)'], h: ['打不過就先升級，或換一位治療上場。', 'Stuck? Level up first, or bring a healer.'], g: 5, v: () => Math.min(5, best()), rw: { gems: 30 }, go: act('fight') },
    { id: 'gear', ic: '🎒', t: ['穿上一件裝備', 'Wear one piece of gear'], h: ['每一關第一次通過都會掉裝備。裝備頁按「配整隊」會自動挑好。', 'Every first clear drops gear. Dress the team picks it for you.'], v: () => (Object.values(obj(obj(S().gear).equipped)).some(x => Object.values(obj(x)).some(Boolean)) ? 1 : 0), rw: { gems: 30 }, go: () => { D.UI.go('team'); act('eqv2pagetab', { page: 'gear' })(); } },
    { id: 'el', ic: '🔥', t: ['觸發一次元素反應', 'Trigger an element reaction'], h: ['讓兩種不同元素的角色打同一個敵人，例如水＋火會「沸茶」。', 'Hit one enemy with two different elements, such as water and fire.'], v: () => (Object.keys(obj(S().elemSeen)).length ? 1 : 0), rw: { gems: 20 }, go: act('elemguide') },
    { id: 'modes', ic: '🔮', t: ['四種玩法各贏一關', 'Win once in all four modes'], h: ['轉珠、自動、連線、點消。每種玩法的關卡進度分開算。', 'Puzzle, Auto, Chain and Tap. Each keeps its own progress.'], g: 4, v: () => MODES.filter(m => cl(m) > 0).length, rw: { gems: 50 }, go: act('fight') },
    { id: 'style', ic: '🎴', t: ['組出一支流派隊', 'Build a playstyle team'], h: ['換掉一開始的隊伍，同一個流派放 3 位就會啟動。說明裡有範例隊，也能直接找角色。', 'Change your first team: three members of one playstyle switch it on. The guide has example teams and a Find button.'], v: () => (S().team.slice().sort().join() !== D.STARTERS.slice().sort().join() && D.Style && Object.values(D.Style.active(S().team)).some(Boolean) ? 1 : 0), rw: { gems: 50 }, go: act('styleinfo') },
    { id: 'save', ic: '💾', t: ['存一組隊伍', 'Save a team'], h: ['編隊頁的 1～8，點空格就能存。', 'Tap an empty slot from 1 to 8 on the Team page.'], v: () => (D.Teams && D.Teams.slots().some(Boolean) ? 1 : 0), rw: { gems: 30 }, go: () => { D.UI.go('team'); act('teams')(); } },
    { id: 'luck', ic: '🃏', t: ['賭一次茶牌', 'Gamble on a tea card'], h: ['組 3 位「賭運茶牌」的角色，進轉珠、連線或點消，點左上角的牌。', 'Bring three Tea Card Gamble members into Puzzle, Chain or Tap and tap the card at the top left.'], v: () => (obj(obj(S().gd).f).luck ? 1 : 0), rw: { gems: 30 }, go: act('stylefind', { k: 'luck' }) },
    { id: 'rhythm', ic: '🎵', t: ['玩一次節奏舞台', 'Play the Rhythm Stage'], h: ['第一次先按「校正聲音」會比較好打。', 'Press Sync first so taps match the sound.'], v: () => { const r = obj(S().rh); return (r.n | 0) > 0 || Object.keys(obj(r.best)).length ? 1 : 0; }, rw: { gems: 30 }, go: act('rhythm') },
    { id: 'boss', ic: '👑', t: ['挑戰一次每週首領', 'Fight the weekly boss'], h: ['第 10 關之後開放。打不倒沒關係，傷害越高分數越高。', 'Opens after stage 10. You cannot beat it; just deal as much damage as you can.'], v: () => { const w = obj(S().wb); return (w.n | 0) > 0 || (w.hi | 0) > 0 ? 1 : 0; }, rw: { gems: 50 }, go: act('weekly') }
  ];
  const ALL = { gems: 150, leaf: 5 }, IDS = STEPS.map(x => x.id);
  const rec = () => { const o = obj(S().gd), c = obj(o.c), f = obj(o.f); return (S().gd = { c: Object.fromEntries(IDS.filter(k => c[k]).map(k => [k, 1])), f: f.luck ? { luck: 1 } : {}, all: o.all ? 1 : 0 }); };
  const give = r => { const s = S(); s.gold += r.gold || 0; s.gems += r.gems || 0; s.leaf = (s.leaf | 0) + (r.leaf || 0); };
  const T = D.Start = {
    STEPS, ALL, rec,
    list() { const c = rec().c; return STEPS.map(x => { const goal = x.g || 1; let val = 0; try { val = x.v() || 0; } catch (e) { /* 舊存檔少欄位 */ } return { id: x.id, x, goal, val, claimed: !!c[x.id], done: !!c[x.id] || val >= goal }; }); },
    claim(id) { const i = T.list().find(y => y.id === id); if (!i || !i.done || i.claimed) return null; S().gd.c[id] = 1; give(i.x.rw); G().save(); return i.x.rw; },
    claimAll() { const t = { gold: 0, gems: 0, leaf: 0 }; let n = 0; for (const i of T.list()) { const r = T.claim(i.id); if (r) { n++; for (const k in t) t[k] += r[k] || 0; } } return n ? t : null; },
    bonus() { const r = rec(); return { ready: !r.all && IDS.every(k => r.c[k]), claimed: !!r.all }; },
    claimBonus() { if (!T.bonus().ready) return null; S().gd.all = 1; give(ALL); G().save(); return ALL; },
    todo() { return T.list().filter(i => i.done && !i.claimed).length + (T.bonus().ready ? 1 : 0); },
    over: () => !!rec().all, flag(k) { rec().f[k] = 1; G().save(); }
  };
  const b0 = G().badge; if (b0) G().badge = function () { const b = b0.apply(this, arguments); b.quest = (b.quest | 0) + T.todo(); return b; };

  const UI = D.UI; if (!UI || !UI.ACT || typeof document === 'undefined') return;
  const ACT = UI.ACT, rwT = r => [r.gold ? '🪙' + r.gold : '', r.gems ? '💎' + r.gems : '', r.leaf ? '🍃' + r.leaf : ''].filter(Boolean).join(' ');
  /* 任務頁「新手」分頁 */
  T.html = () => {
    const l = T.list(), n = l.filter(i => i.claimed).length, cur = l.find(i => !i.done), rd = l.filter(i => i.done && !i.claimed).length, b = T.bonus();
    return `<div class="gs-top"><b>${L(`新手任務 ${n} / ${l.length}`, `Starter tasks ${n} / ${l.length}`)}</b><span>${L('不用照順序，做到就能領', 'Any order, claim as you go')}</span></div><div class="qbar"><i style="width:${n / l.length * 100}%"></i></div>
      ${rd > 1 ? `<div class="row" style="justify-content:center;margin:8px 0"><button class="btn primary" data-act="gsall">${L('全部領取', 'Claim all')}</button></div>` : ''}
      ${l.map(i => `<div class="qrow${i.done && !i.claimed ? ' on' : ''}${i.claimed ? ' fin' : ''}${i === cur ? ' gs-cur' : ''}"><div class="qi">${i.x.ic}</div><div class="qm"><b>${L(i.x.t[0], i.x.t[1])}</b><small>${i.claimed ? rwT(i.x.rw) : L(i.x.h[0], i.x.h[1])}</small>${i.claimed ? '' : `<small class="gs-rw">${i.goal > 1 && !i.done ? `${i.val} / ${i.goal}・` : ''}${rwT(i.x.rw)}</small>`}</div><div class="qr">${i.claimed ? `<span class="qdone">✓</span>` : i.done ? `<button class="btn gold sm" data-act="gsclaim" data-id="${i.id}">${L('領取', 'Claim')}</button>` : `<button class="btn sm" data-act="gsgo" data-id="${i.id}">${L('前往', 'Go')}</button>`}</div></div>`).join('')}
      <div class="qrow${b.ready ? ' on' : ''}${b.claimed ? ' fin' : ''}"><div class="qi">🎉</div><div class="qm"><b>${L('全部完成大獎', 'All-clear reward')}</b><small class="gs-rw">${rwT(ALL)}</small></div><div class="qr">${b.claimed ? '<span class="qdone">✓</span>' : b.ready ? `<button class="btn gold sm" data-act="gsbonus">${L('領取', 'Claim')}</button>` : `<span class="qwait">${L(`還有 ${l.length - n} 項`, `${l.length - n} left`)}</span>`}</div></div>`;
  };
  /* 首頁的一條提示:現在該做什麼 */
  T.barHTML = () => {
    if (T.over() || best() >= 100) return ''; const l = T.list(), rd = T.todo(), cur = l.find(i => !i.done), n = l.filter(i => i.claimed).length;
    return `<button class="gs-bar${rd ? ' on' : ''}" data-act="gsopen"><span>🔰</span><b>${rd ? L(`新手任務有 ${rd} 份獎勵可以領`, `${rd} starter reward${rd > 1 ? 's' : ''} to claim`) : cur ? L(cur.x.t[0], cur.x.t[1]) : ''}</b><em>${n}/${l.length}</em><i>›</i></button>`;
  };
  const got = r => { if (!r) return; D.sfx && D.sfx('coin'); UI.toast(L('獲得 ', 'Got ') + rwT(r)); UI.updateRes(); UI.RENDER.quest(); };
  Object.assign(ACT, {
    gsopen() { UI.go('quest'); ACT.qtab({ k: 'guide' }); }, gsclaim(d) { got(T.claim(d.id)); }, gsall() { got(T.claimAll()); }, gsbonus() { got(T.claimBonus()); },
    gsgo(d) { const x = STEPS.find(y => y.id === d.id); if (x) x.go(); }
  });
  const bet0 = ACT.luckbet; if (bet0) ACT.luckbet = function () { T.flag('luck'); return bet0.apply(this, arguments); };
  const css = document.createElement('style'); css.textContent = `
  .gs-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 2px 6px}.gs-top span{font-size:12px;color:#cbbfe8}.gs-rw{display:block;margin-top:2px;font-weight:700;color:#fff!important}.qrow.gs-cur{border-color:#efeaff!important}
  html body #app#app#app .gs-bar{position:relative;z-index:3;display:flex;align-items:center;gap:8px;width:calc(100% - 28px);min-height:44px;margin:4px 14px;padding:4px 14px;border:1px solid #d9d6ea88;border-radius:22px;background:#4a3185e6;color:#fff;font-size:14px;text-align:left}.gs-bar b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gs-bar em{font-style:normal;font-size:12px;color:#cbbfe8}.gs-bar i{font-style:normal;font-size:20px}html body #app#app#app .gs-bar.on{background:#efeaff;color:#2a1a55}.gs-bar.on em{color:#5a4690}`; document.head.appendChild(css);
})();
