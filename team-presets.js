/* 夢境茶會 — 隊伍存檔(DC.Teams)2026-12-24
 * 8 格,每格存 4 位角色和順序(第 1 位 = 隊長)。裝備跟著角色走,所以不用另外存。
 * 存檔:S.teams = [{ n: 自訂名稱('' = 自動命名), t: [角色 id] } | null, …]。讀取時一律經過 slots() 整理,壞資料不會影響遊戲。
 * 畫面:編隊頁隊伍下方一排 1~8(點一下切換)+「管理」;出戰視窗也有同一排(只列存過的)。 */
(function () {
  'use strict';
  const D = globalThis.DC; if (!D || !D.Game) return;
  const N = 8, MAXN = 12, L = (zh, en) => (D.L ? D.L(zh, en) : zh), G = () => D.Game;
  const clean = x => {
    if (!x || !Array.isArray(x.t)) return null; const t = [];
    for (const id of x.t) if (typeof id === 'string' && D.charById[id] && !t.includes(id) && t.length < D.CFG.teamSize) t.push(id);
    return t.length ? { n: typeof x.n === 'string' ? x.n.trim().slice(0, MAXN) : '', t } : null;
  };
  const slots = () => { const a = Array.isArray(G().s.teams) ? G().s.teams : []; return Array.from({ length: N }, (_, i) => clean(a[i])); };
  const put = (i, v) => { if (!(i >= 0 && i < N)) return false; const a = slots(); a[i] = v ? clean(v) : null; G().s.teams = a; G().save(); return true; };
  const same = t => t.join() === G().s.team.join(), cur = () => slots().findIndex(x => x && same(x.t));
  /* 自動名稱:啟動中、成員最多的流派(日夜切換排最後);沒有就叫「隊伍 N」 */
  const styleOf = t => { if (!D.Style || !D.Style.INFO || !D.Style.active) return []; const a = D.Style.active(t); return Object.keys(D.Style.INFO).filter(k => a[k]).sort((p, q) => (q !== 'dusk') - (p !== 'dusk') || D.Style.count(t, q) - D.Style.count(t, p)); };
  const nameOf = (x, i) => { if (x && x.n) return x.n; const k = x ? styleOf(x.t) : []; return k.length ? D.Style.name(k[0]) : L(`隊伍 ${i + 1}`, `Team ${i + 1}`); };
  const T = D.Teams = {
    N, slots, cur, nameOf,
    save(i) { const o = slots()[i]; return put(i, { n: o ? o.n : '', t: G().s.team.slice() }); },
    rename(i, n) { const o = slots()[i]; return o ? put(i, { n: String(n || ''), t: o.t }) : false; },
    remove: i => put(i, null),
    use(i) { const o = slots()[i]; if (!o) return false; const t = o.t.filter(id => G().owned(id)); if (!t.length) return false; G().s.team = t; G().save(); return true; }
  };

  const UI = D.UI; if (!UI || !UI.ACT || typeof document === 'undefined') return;
  const esc = s => UI.esc(s), face = id => { const c = D.charById[id]; return `<i class="tp-f" style="${UI.faceBg ? UI.faceBg(c, 2.4, 1, 0.4) : ''}" title="${esc(c.name)}"></i>`; };
  /* 一排 1~8。only = 只列存過的(出戰視窗) */
  T.barHTML = only => {
    const a = slots(), c = cur(); if (only && !a.some(Boolean)) return '';
    return `<div class="tp-bar${only ? ' only' : ''}"><span class="tp-t">💾 ${only ? L('隊伍', 'Team') : L('隊伍存檔', 'Saved teams')}${only ? '' : `<b>${c >= 0 ? esc(nameOf(a[c], c)) : ''}</b>`}</span>${only ? '' : `<button class="tp-m" data-act="teams">${L('管理', 'Manage')}</button>`}<div class="tp-row">${a.map((x, i) => (only && !x ? '' : `<button class="tp-c${x ? '' : ' empty'}${i === c ? ' on' : ''}" data-act="${x ? 'teamuse' : 'teams'}" data-i="${i}" aria-label="${esc(x ? nameOf(x, i) : L(`第 ${i + 1} 格，空的`, `Slot ${i + 1}, empty`))}">${x ? i + 1 : '＋'}</button>`)).join('')}</div></div>`;
  };
  let ov = null, ask = -1, edit = -1;
  const rowHTML = (x, i, c) => {
    if (edit === i && x) return `<div class="tp-item"><div class="tp-h"><em>${i + 1}</em><input class="tp-in" maxlength="${MAXN}" value="${esc(x.n)}" placeholder="${esc(nameOf({ n: '', t: x.t }, i))}" aria-label="${L('隊伍名稱', 'Team name')}"></div><div class="tp-b"><button class="btn sm" data-act="teamdel" data-i="${i}">${L('刪除', 'Delete')}</button><button class="btn sm primary" data-act="teamname" data-i="${i}">${L('完成', 'Done')}</button></div></div>`;
    if (!x) return `<div class="tp-item none"><div class="tp-h"><em>${i + 1}</em><span>${L('空的', 'Empty')}</span></div><div class="tp-b"><button class="btn sm" data-act="teamsave" data-i="${i}">${L('存入目前隊伍', 'Save current team')}</button></div></div>`;
    const st = styleOf(x.t), on = i === c;
    return `<div class="tp-item${on ? ' on' : ''}"><div class="tp-h"><em>${i + 1}</em><strong>${esc(nameOf(x, i))}</strong>${st.length ? `<span class="tp-s">${st.map(k => D.Style.INFO[k].ic).join('')}</span>` : ''}<button class="tp-e" data-act="teamedit" data-i="${i}">✎ ${L('改名', 'Edit')}</button></div>
      <div class="tp-g"><div class="tp-fs">${x.t.map(face).join('')}</div><div class="tp-b">${on ? `<span class="tp-on">✓ ${L('使用中', 'In use')}</span>` : `<button class="btn sm${ask === i ? ' warn' : ''}" data-act="teamsave" data-i="${i}">${ask === i ? L('確定覆蓋？', 'Replace?') : L('覆蓋', 'Replace')}</button><button class="btn sm primary" data-act="teamuse" data-i="${i}">${L('換上', 'Use')}</button>`}</div></div></div>`;
  };
  const draw = () => { if (!ov) return; const s = ov.querySelector('.sheet'), a = slots(), c = cur(), top = s.scrollTop;
    s.innerHTML = `<h3 class="tp-title">${L('隊伍存檔', 'Saved teams')}</h3><p class="sub">${L('最多 8 組。會記住角色和順序（第 1 位是隊長），裝備跟著角色走。', 'Up to 8 teams. Keeps the members and their order (the first is the leader). Gear stays with each character.')}</p>${a.map((x, i) => rowHTML(x, i, c)).join('')}<button class="btn" style="width:100%;margin-top:10px" data-act="closeov">${L('關閉', 'Close')}</button>`; s.scrollTop = top; };
  const changed = () => { if (UI.onTeamChange) UI.onTeamChange(); if (UI.refresh) UI.refresh(); if (UI.fightRedraw) UI.fightRedraw(); };
  Object.assign(UI.ACT, {
    teams() { if (ov) return; ask = edit = -1; ov = UI.sheet('', () => { ov = null; }); draw(); },
    teamuse(d) { const i = +d.i, x = slots()[i]; if (!x || !T.use(i)) return; D.sfx && D.sfx('drop'); ask = edit = -1; changed(); draw(); UI.toast(L(`換上「${nameOf(x, i)}」`, `Switched to ${nameOf(x, i)}`)); },
    teamsave(d) { const i = +d.i; if (slots()[i] && ask !== i) { ask = i; draw(); return; } T.save(i); ask = -1; D.sfx && D.sfx('tap'); changed(); draw(); UI.toast(L(`已存到第 ${i + 1} 格`, `Saved to slot ${i + 1}`)); },
    teamedit(d) { edit = +d.i; ask = -1; draw(); const n = ov && ov.querySelector('.tp-in'); if (n) n.focus(); },
    teamname(d) { const n = ov && ov.querySelector('.tp-in'); if (n) T.rename(+d.i, n.value); edit = -1; changed(); draw(); },
    teamdel(d) { T.remove(+d.i); edit = -1; changed(); draw(); UI.toast(L('已刪除這一格', 'Slot cleared')); }
  });
})();
