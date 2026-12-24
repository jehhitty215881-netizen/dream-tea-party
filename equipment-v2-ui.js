/* Dream Tea Party — Equipment V2 player-facing entry and safe preview.
 * Read-only preview only: this file never commits a save migration or enables the V2 flag.
 */
(function () {
  'use strict';
  const D = globalThis.DC, UI = D && D.UI, G = D && D.Game, EQ = D && D.Equip, V = D && D.EquipV2Draft;
  if (!D || !UI || !G || !EQ || !V) return;
  let selected = null;
  let pendingGearId = null;

  const PREF_KEY = 'dtp_equipment_ui_preferences_v1';
  const DEFAULT_PREFS = { sort:'rarity', rarity:'', setId:'', locked:false, unworn:false, groupBySet:true, preference:'output', allowTakeFromOthers:true };
  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREF_KEY), parsed = raw ? JSON.parse(raw) : {};
      return Object.assign({}, DEFAULT_PREFS, parsed && typeof parsed === 'object' ? parsed : {});
    } catch (e) { return Object.assign({}, DEFAULT_PREFS); }
  }
  let gearPrefs = loadPrefs();
  let lastOptimization = null;
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(gearPrefs)); } catch (e) { /* storage may be unavailable */ }
  }
  function filterButton(action, key, value, label, active) {
    return '<button type="button" class="eqv2-filter-chip' + (active ? ' on' : '') + '" data-act="' + action + '" data-k="' + esc(key) + '" data-v="' + esc(value) + '">' + label + '</button>';
  }

  const esc = UI.esc || (s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
  const slotName = id => (V.SLOTS.find(x => x.id === id) || {}).name || id;
  // 稀有度前面加 UI 素材的寶石(UR 金、SSR 藍、SR 紫、R 銀;assets/ui/kit)
  const GEM = {UR:'gold',SSR:'blue',SR:'purple',R:'silver'};
  const rarityLabel = r => (GEM[r] ? '<img class="kit-gem" src="assets/ui/kit/gem-' + GEM[r] + '.webp" alt="" draggable="false">' : '') + ({UR:'UR',SSR:'SSR',SR:'SR',R:'R'}[r] || esc(r || '—'));
  const statText = st => {
    if (!st) return '尚未設定數值';
    const names = {hp:'生命',atk:'攻擊',def:'防禦',atkPct:'攻擊%',hpPct:'生命%',defPct:'防禦%',critRate:'暴擊率',critDamage:'暴擊傷害',speed:'速度',effectHit:'效果命中',effectResist:'效果抵抗',energyRegen:'能量回復',healingBonus:'治療加成',reactDmg:'反應傷害'};
    const rows = Object.entries(st).filter(x => x[1] != null).map(([k,v]) => (names[k] || k) + ' +' + v + '%');
    return rows.length ? rows.join(' ・ ') : '數值待校準';
  };
  function subStatText(list) {
    if (!Array.isArray(list) || !list.length) return '尚未設定副屬性';
    return list.map(x => {
      const name = ({atkPct:'攻擊',hpPct:'生命',defPct:'防禦',critRate:'暴擊率',critDamage:'暴擊傷害',speed:'速度',effectHit:'效果命中',effectResist:'效果抵抗',energyRegen:'能量回復',healingBonus:'治療加成',reactDmg:'反應傷害'}[x.stat] || SET_STAT_NAMES[x.stat] || '未知屬性');
      return name + (x.value == null ? '（待校準）' : ' +' + x.value + '%');
    }).join(' ・ ');
  }
  const SET_STAT_NAMES = { critRate: '暴擊率', dotDamage: '持續傷害', energyRegen: '能量回復', hpPct: '生命', effectHit: '效果命中', healingBonus: '治療加成' };
  const SET_TRIGGER_NAMES = { crit: '暴擊時', dotTick: '持續傷害結算時', ultimate: '施放必殺時', hitTaken: '受到攻擊時', controlSuccess: '控制成功時', healAlly: '治療隊友時' };
  const SET_EFFECT_NAMES = { attackUp: '攻擊提升', bonusDotHit: '追加持續傷害', speedUp: '速度提升', shield: '獲得護盾', teamSpeedUp: '全隊速度提升', targetDamageReduction: '目標受到傷害降低' };
  function setEffectText(effect) {
    if (!effect) return '效果資料待確認';
    if (effect.text) return effect.text;   // 模式專屬 / 元素套裝直接寫好的說明
    if (effect.react) return setEffectText(Object.assign({}, effect, { react: null })) + '；' + effect.react;   // 2026-12-21 通用套裝 4 件多一條元素反應效果
    if (effect.stat) return (SET_STAT_NAMES[effect.stat] || effect.stat) + ' +' + effect.value + (effect.unit || '%');
    if (effect.effect === 'bonusDotHit') return '持續傷害結算時：' + (effect.chance != null ? effect.chance : 20) + '% 機率再追加一次';
    const trigger = SET_TRIGGER_NAMES[effect.trigger] || effect.trigger || '條件觸發';
    const name = SET_EFFECT_NAMES[effect.effect] || effect.effect || '特殊效果';
    const chance = effect.chance != null ? ' ' + effect.chance + '% 機率' : '';
    const value = effect.value != null ? ' +' + effect.value + (effect.basis === 'maxHpPct' ? '% 最大生命' : '%') : '';
    const turns = effect.turns ? '，持續 ' + effect.turns + ' 回合' : '';
    return trigger + '：' + name + chance + value + turns;
  }
  function previewSave() {
    if (G.s.gear && G.s.gear.version >= V.version) return G.s;
    return V.migratePreview(G.s, EQ.ITEMS, EQ.ENH).save;
  }
  /* 同一畫面重畫(篩選、排序、鎖定、穿戴…):經過 UI.RENDER 的 keepScroll,保留捲動位置,也會補上頁籤 */
  function rerenderGear() { if (UI.cur === 'gear' && UI.RENDER && UI.RENDER.gear) UI.RENDER.gear(); else renderGear(); }
  function renderGear() {
    const screen = document.getElementById('s-gear');
    if (!screen) return;
    const s = G.s, ids = (s.team || []).filter(id => G.owned(id));
    if (!selected || !ids.includes(selected)) selected = ids[0] || Object.keys(s.owned || {})[0] || null;
    let ps = null, err = '';
    try { ps = previewSave(); } catch (e) { err = e && e.message ? e.message : '預覽暫時無法產生'; }
    const gear = ps && ps.gear, eq = gear && gear.equipped && gear.equipped[selected] || {};
    const items = gear && gear.items || {};
    const v2On = !!(s.gear && s.gear.version >= V.version);
    const equippedIndex = v2On ? V.equippedIndex(s.gear) : {};
    const char = selected && D.charById[selected];
    const tabs = ids.map(id => {
      const c = D.charById[id], on = id === selected, own = G.owned(id) || {};
      const art = D.art && D.art[id], rar = c ? D.rarOf(c) : '';
      const artStyle = art ? 'background-image:url(&quot;' + esc(art.src) + '&quot;);background-position:' + esc(art.pos || 'center') : '';
      const artFallback = art ? '' : '<span class="eqv2-char-fallback">' + esc(String((c && c.name) || id).slice(0, 1)) + '</span>';
      return '<button class="eqv2-char' + (on ? ' on' : '') + '" data-act="gearchar" data-id="' + esc(id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="eqv2-char-art" style="' + artStyle + '">' + artFallback +
        '<i class="eqv2-char-rarity">' + esc(rar) + '</i>' +
        (on ? '<i class="eqv2-char-current">目前</i>' : '') + '</span>' +
        '<b class="eqv2-char-name">' + esc((c && c.name) || id) + '</b>' +
        '<small class="eqv2-char-level">Lv.' + esc(own.lv || 1) + '</small></button>';
    }).join('');
    const slots = V.SLOTS.map((sl, i) => {
      const uid = eq[sl.id], it = uid && items[uid];
      return '<button type="button" class="eqv2-orbit-slot pos-' + i + (it ? ' has-item r-' + esc(it.rarity) : ' is-empty') + '" data-act="eqv2pick" data-slot="' + esc(sl.id) + '"' + (it ? ' data-uid="' + esc(it.id || uid) + '"' : '') + '>' +
        '<span class="eqv2-slot-icon">' + (D.GearArt ? D.GearArt.img(it || { slot: sl.id }, '', 34) : esc(sl.icon)) + '</span><span class="eqv2-orbit-copy"><b>' + esc(sl.name) + '</b>' +
        (it ? '<strong>' + esc(it.name || it.legacyId || uid) + '</strong><small class="eqv2-slot-rar">' + rarityLabel(it.rarity) + '</small><small class="eqv2-slot-stat">' + statText(it.mainStat).split(' ・ ').map(x => '<span>' + esc(x) + '</span>').join('') + '</small>' : '<em>＋ 裝備</em>') +
        '</span><span class="eqv2-slot-mark">' + (it ? '✦' : '<img class="kit-ico" src="assets/ui/kit/plus.webp" alt="＋" draggable="false">') + '</span></button>';
    }).join('');
    const artSrc = D.art && D.art[selected] && D.art[selected].src;
    const artPos = D.art && D.art[selected] && D.art[selected].pos || 'center top';
    const inventoryStatus = v2On ? V.inventoryStatus(s) : { count:Object.keys(items).length, limit:V.MAX_ITEMS || 3000, nearLimit:false, full:false };
    const invResult = V.listItems(ps, {
      rarity: gearPrefs.rarity || undefined, setId: gearPrefs.setId || undefined,
      locked: gearPrefs.locked ? true : undefined, equipped: gearPrefs.unworn ? false : undefined,
      sort: gearPrefs.sort
    });
    const invEntries = invResult.ok ? invResult.items : [];
    const inv = invEntries.map(entry => entry.item);
    const setCounts = v2On ? EQ.setCounts(ps, selected) : {};
    const setAcqGuide = v2On
      ? '<div class="eqv2-acq-guide">' +
        '<p>🗝 套裝秘境：六套各一座，可無限重刷，每次勝利必掉 1 件「該套」裝備；層數越高越容易出 UR／SR。</p>' +
        '<p>📖 主線關卡：每一關第一次通過掉 1 件，套裝依關卡固定（第 1、7、13… 關月影，第 2、8… 關赤焰，依序輪替）；首領關至少 SR。</p>' +
        '<p>🫖 茶會活動：第 5 關首通固定 SR；第 10 關首通為 UR 25%／SR 75%；全通獎勵固定 UR；重打約 50% 掉 1 件（套裝隨機）。</p>' +
        '<p>🗼 無盡挑戰塔：每 10 層首通給 SR；每 50 層首通給 UR（套裝隨機）。</p>' +
        '<small>所有掉落都可能是六個部位中的任何一個，包含頭飾。</small>' +
        (UI.dungeonHTML ? '<div style="margin-top:8px"><button type="button" class="btn gold sm" data-act="dungeon">🗝 前往套裝秘境</button></div>' : '') + '</div>'
      : '<div class="eqv2-acq-guide pending"><b>⚠ 套裝掉落尚未對目前存檔生效</b>' +
        '<p>目前這份存檔尚未完成 V2 裝備資料轉換。活動與挑戰塔的裝備獎勵仍會進入舊裝備庫，不會累積到這六套。</p>' +
        '<small>為保護既有裝備與存檔，V2 轉換目前保持關閉；完成備份、舊存檔驗證與安全轉換後，才會啟用套裝收集掉落。</small></div>';
    const bonus = gear ? V.statBonus(gear, selected) : {};
    const bonusLabels = {hp:'生命加成',atk:'攻擊加成',def:'防禦加成',speed:'速度',critRate:'暴擊率',critDamage:'暴擊傷害',effectHit:'效果命中',effectResist:'效果抵抗',energyRegen:'能量回復',healingBonus:'治療加成',reactDmg:'反應傷害'};
    const bonusRows = Object.keys(bonusLabels).filter(key => Number(bonus[key]) > 0).map(key =>
      '<div class="eqv2-effect-stat"><span>' + bonusLabels[key] + '</span><b>+' + (Math.round(Number(bonus[key]) * 1000) / 10).toFixed(1) + '%</b></div>'
    ).join('');
    const equippedCount = Object.values(eq).filter(uid => uid && items[uid]).length;
    const effectSummary = '<section class="eqv2-panel eqv2-effect-panel"><div class="eqv2-section-head"><b>✧ 裝備效果總覽</b><span>' + equippedCount + ' / 6 部位</span></div>' +
      '<div class="eqv2-effect-caption">' + (v2On ? '目前穿戴屬性合計' : '安全轉換預覽・尚未寫入存檔') + '</div>' +
      (bonusRows ? '<div class="eqv2-effect-grid">' + bonusRows + '</div>' : '<div class="eqv2-effect-empty">尚無可顯示的裝備加成。穿戴裝備後，計算結果會列在這裡。</div>') +
      '<small class="eqv2-effect-footnote">' + (v2On ? '數值依目前六個部位的有效裝備資料加總，四種模式都有效：爆擊／爆傷、速度與能量回復（技能冷卻加快）、效果命中／抵抗、治療加成。' : '這些數值僅供轉換前檢視，不會改動目前存檔或直接套用到戰鬥。') + '</small></section>';
    /* 2026-12-20:套裝區精簡成一張小表(穿戴 x/6、背包件數),效果與取得方式收進可展開的區塊,不再佔一大片 */
    const setInventoryCounts = Object.create(null);
    Object.values(items).forEach(it => { if (it && it.setId && V.SETS[it.setId]) setInventoryCounts[it.setId] = (setInventoryCounts[it.setId] || 0) + 1; });
    const setIcon = id => (D.GearArt && D.GearArt.setSrc(id, 'head')) ? '<img class="eqv2-mini-art" src="' + esc(D.GearArt.setSrc(id, 'head')) + '" alt="" draggable="false">' : '';
    const MODE_TAG = { puzzle: '轉珠', chain: '連線', tap: '點消', elem: '元素', style: '流派' };
    // 2026-12-21:只列出這位角色身上「生效中」的套裝(同一套穿 2 件以上);其他套裝看秘境或「套裝取得方式」
    const setRows = Object.keys(V.SETS).filter(id => (setCounts[id] || 0) >= 2).map(id => {
      const set = V.SETS[id], n = setCounts[id] || 0, bag = setInventoryCounts[id] || 0;
      const lv = n >= 4 ? ' four' : n >= 2 ? ' two' : '';
      return '<details class="eqv2-mini-set' + lv + '"><summary>' + setIcon(id) + '<b>' + esc(set.name) + ((set.mode || set.el || set.style) ? '<i class="eqv2-mode-tag">' + MODE_TAG[set.mode || (set.el ? 'elem' : 'style')] + '</i>' : '') + '</b>' +
        '<span class="eqv2-mini-n" title="目前角色穿戴">' + n + '/6</span><span class="eqv2-mini-bag" title="背包裡這套的件數">背包 ' + bag + '</span></summary>' +
        '<small class="' + (n >= 2 ? 'met' : '') + '">2 件：' + esc(setEffectText(set.two)) + (n >= 2 ? ' ✓' : '') + '</small>' +
        '<small class="' + (n >= 4 ? 'met' : '') + '">4 件：' + esc(setEffectText(set.four)) + (n >= 4 ? ' ✓' : '') + '</small><small class="eqv2-mini-bagline">背包裡有 ' + bag + ' 件</small></details>';
    }).join('');
    const setProgress = '<section class="eqv2-panel eqv2-sets eqv2-sets-mini"><div class="eqv2-section-head"><b>套裝</b><span>' + Object.keys(setCounts).filter(k => setCounts[k] >= 2).length + ' 種生效中</span></div>' +
      (setRows ? '<div class="eqv2-mini-grid">' + setRows + '</div><p class="eqv2-set-note">點套裝看 2 件／4 件效果。標著轉珠／連線／點消的只在那個模式有效。</p>'
        : '<p class="eqv2-set-note eqv2-set-none">目前沒有生效的套裝。同一套穿 2 件以上才會生效，穿上後會列在這裡。</p>') +
      '<details class="eqv2-mini-acq"><summary>✦ 套裝取得方式</summary>' + setAcqGuide + '</details></section>';
    const inventorySetProgress = '';
    const sortControls = '<div class="eqv2-filter-row"><span>排序</span>' +
      filterButton('eqv2filter','sort','rarity','稀有度',gearPrefs.sort==='rarity') +
      filterButton('eqv2filter','sort','newest','最新取得',gearPrefs.sort==='newest') +
      filterButton('eqv2filter','sort','totalStat','總屬性',gearPrefs.sort==='totalStat') + '</div>';
    const rarityControls = '<div class="eqv2-filter-row"><span>稀有度</span>' +
      filterButton('eqv2filter','rarity','','全部',!gearPrefs.rarity) +
      ['UR','SSR','SR','R'].map(x=>filterButton('eqv2filter','rarity',x,x,gearPrefs.rarity===x)).join('') + '</div>';
    const setControls = '<div class="eqv2-filter-row"><span>套裝</span>' +
      filterButton('eqv2filter','setId','','全部',!gearPrefs.setId) +
      Object.keys(V.SETS).map(id=>filterButton('eqv2filter','setId',id,esc(V.SETS[id].name),gearPrefs.setId===id)).join('') +
      filterButton('eqv2filter','setId','none','無套裝',gearPrefs.setId==='none') + '</div>';
    const toggleControls = '<div class="eqv2-filter-row">' +
      filterButton('eqv2filter','locked',gearPrefs.locked?'0':'1','🔒 只看上鎖',gearPrefs.locked) +
      filterButton('eqv2filter','unworn',gearPrefs.unworn?'0':'1','只看閒置',gearPrefs.unworn) +
      filterButton('eqv2filter','groupBySet',gearPrefs.groupBySet?'0':'1','依套裝分組',gearPrefs.groupBySet) +
      filterButton('eqv2filter','clear','1','清除篩選',false) + '</div>';
    const modeName = m => ({ puzzle: '轉珠', chain: '連線', tap: '點消', auto: '自動' }[m] || '轉珠');
    const optimizerControls = v2On ? '<section class="eqv2-panel eqv2-optimizer"><div class="eqv2-section-head"><b>✦ 智慧配裝</b><span>依「' + esc(modeName(G.s.mode)) + '」模式・套裝也算進去</span></div>' +
      '<div class="eqv2-filter-row"><span>評分偏好</span>' +
      filterButton('eqv2pref','preference','output','輸出',gearPrefs.preference==='output') +
      filterButton('eqv2pref','preference','survival','生存',gearPrefs.preference==='survival') +
      filterButton('eqv2pref','preference','support','輔助',gearPrefs.preference==='support') + '</div>' +
      '<div class="eqv2-filter-row">' + filterButton('eqv2pref','allowTakeFromOthers',gearPrefs.allowTakeFromOthers?'0':'1','允許從其他角色取裝',gearPrefs.allowTakeFromOthers) + filterButton('eqv2pref','autoMode',gearPrefs.autoMode?'0':'1','換模式自動配裝',gearPrefs.autoMode) + '</div>' +
      '<div class="eqv2-item-actions"><button class="btn gold" data-act="eqv2optimize">配這位</button><button class="btn" data-act="eqv2optimizeteam">配整隊</button>' +
      (lastOptimization ? '<button class="btn" data-act="eqv2undo">復原</button>' : '') + '</div>' +
      '<small class="eqv2-set-note">會看目前的模式、角色的定位和元素，自動湊 4＋2 或 2＋2＋2 套裝。上鎖的裝備不會被移動，也不會分解任何裝備。</small></section>' : '';
    const salvageControls = v2On ? '<div class="eqv2-filter-row eqv2-salvage-row"><span>批次分解</span>' +
      ['R','SR','UR'].map(r=>'<button type="button" class="eqv2-filter-chip" data-act="eqv2salvage" data-rarity="' + r + '">分解閒置 ' + r + '</button>').join('') + '</div><button type="button" class="btn eqv2-fuse-open" data-act="eqv2fuse">⚗ 裝備合成</button>' : '';
    const warning = v2On && inventoryStatus.nearLimit ? '<div class="eqv2-cap-warning">⚠ 裝備庫已達 ' + inventoryStatus.count + ' / ' + inventoryStatus.limit + ' 件，請整理閒置裝備；鎖定與穿戴中的裝備不會列入批次分解。</div>' : '';
    const trimNotice = s.eqTrimNotice ? '<div class="eqv2-cap-warning">' +
      (s.eqTrimNotice.error ? '⚠ 上鎖與穿戴中的裝備數量已超過容量上限（' + esc(s.eqTrimNotice.protectedCount) + ' / ' + esc(s.eqTrimNotice.limit) + '），系統沒有刪除任何受保護裝備。請先手動整理。' :
        '⚠ 讀取存檔時已依保護優先順序整理超量裝備，保留穿戴中、上鎖及高稀有度裝備；移除 ' + esc(s.eqTrimNotice.removed) + ' 件。') +
      '<button class="btn" data-act="eqv2dismissTrimNotice">知道了</button></div>' : '';
    const renderItem = it => {
      const where=equippedIndex[it.id], owner=where&&D.charById[where.charId];
      const status=where?'已裝備：'+(owner?owner.name:where.charId):'背包';
      const actions=v2On?'<div class="eqv2-item-actions">' +
        '<button class="btn gold" data-act="eqv2equip" data-uid="' + esc(it.id) + '" ' + (it.locked?'disabled':'') + '>' + (it.locked?'已鎖定':'裝備給目前角色') + '</button>' +
        '<button class="btn" data-act="eqv2lock" data-uid="' + esc(it.id) + '" data-locked="' + (it.locked?'0':'1') + '">' + (it.locked?'解除鎖定':'鎖定') + '</button>' +
        (!where&&!it.locked&&V.SALVAGE[it.rarity]?'<button class="btn" data-act="eqv2salvageone" data-uid="' + esc(it.id) + '">分解</button>':'') +
        '</div>':'';
      const wornTag = where ? '<span class="worn-tag">' + (owner && UI.hasArt && UI.hasArt(owner) ? '<i class="worn-face" style="' + UI.faceBg(owner, 2.4, 1, 0.4) + '"></i>' : '') + '<b>穿戴中</b></span>' : '';
      return '<div class="eqv2-item r-' + esc(it.rarity) + (where ? ' worn' : '') + '">' + wornTag + (D.GearArt ? D.GearArt.img(it, '', 52) : '') +
        '<span class="eqv2-item-rar">' + rarityLabel(it.rarity) + '</span><b>' + esc(it.name||it.legacyId||it.id) + '</b>' +
        '<small>' + esc(slotName(it.slot)) + ' ・ ' + status + (it.locked?' ・ <img class="kit-ico" src="assets/ui/kit/lock.webp" alt="" draggable="false">已鎖定':'') + '</small>' +
        '<small>' + esc(statText(it.mainStat)) + '</small><small>' + esc(subStatText(it.subStats||[])) + '</small>' + (it.setId&&V.SETS[it.setId]?'<small>套裝：' + esc(V.SETS[it.setId].name) + '</small>':'') + actions + '</div>';
    };
    // 2026-12-21:背包改成圖示格,點一下=穿給目前角色,常按=看屬性(詳細卡片放在 holdDetail 裡)
    holdDetail = Object.create(null);
    // 常按的屬性卡(2026-12-21 重新排版:左圖右名、主屬性一格、副屬性一行一條、套裝效果、按鈕一排)
    const STAT_N = {hp:'生命',atk:'攻擊',def:'防禦',atkPct:'攻擊',hpPct:'生命',defPct:'防禦',critRate:'暴擊率',critDamage:'暴擊傷害',speed:'速度',effectHit:'效果命中',effectResist:'效果抵抗',energyRegen:'能量回復',healingBonus:'治療加成',reactDmg:'反應傷害'};
    const holdHTML = (it, where, owner) => {
      const main = Object.entries(it.mainStat || {}).filter(x => x[1] != null);
      const subs = (it.subStats || it.substats || []);
      const set = it.setId && V.SETS[it.setId], n = set ? (setCounts[it.setId] || 0) : 0;
      const row = (k, v) => '<li><span>' + esc(STAT_N[k] || k) + '</span><b>' + (v == null ? '待校準' : '+' + v + '%') + '</b></li>';
      const btn = (act, label, extra, dis) => '<button type="button" class="btn' + (extra || '') + '" data-act="' + act + '" data-uid="' + esc(it.id) + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
      const acts = v2On ? '<div class="eqh-acts">' +
        (where && where.charId === selected ? '<button type="button" class="btn gold" data-act="eqv2holdswap" data-slot="' + esc(it.slot) + '">更換</button>' : btn('eqv2equip', it.locked ? '已鎖定' : '穿上', ' gold', it.locked)) +
        '<button type="button" class="btn" data-act="eqv2lock" data-uid="' + esc(it.id) + '" data-locked="' + (it.locked ? '0' : '1') + '">' + (it.locked ? '解鎖' : '鎖定') + '</button>' +
        (where && where.charId === selected ? '<button type="button" class="btn" data-act="eqv2unequip" data-slot="' + esc(it.slot) + '">卸下</button>' : btn('eqv2salvageone', '分解', '', !!(where || it.locked || !V.SALVAGE[it.rarity]))) + '</div>' : '';
      return '<div class="eqh r-' + esc(it.rarity) + '"><button type="button" class="eqh-x" data-act="eqv2holdclose" aria-label="關閉">✕</button>' +
        '<div class="eqh-head">' + (D.GearArt ? D.GearArt.img(it, 'eqh-art', 76) : '') +
          '<div class="eqh-title"><span class="eqh-rar">' + rarityLabel(it.rarity) + '</span><b>' + esc(it.name || it.legacyId || it.id) + '</b>' +
          '<small>' + esc(slotName(it.slot)) + (where ? ' ・ ' + esc(owner ? owner.name : where.charId) + ' 穿戴中' : ' ・ 背包') + (it.locked ? ' ・ 🔒' : '') + '</small></div></div>' +
        '<div class="eqh-main">' + (main.length ? main.map(([k, v]) => '<span>' + esc(STAT_N[k] || k) + '</span><b>+' + v + '%</b>').join('') : '<span>主屬性</span><b>待校準</b>') + '</div>' +
        (subs.length ? '<ul class="eqh-subs">' + subs.map(x => row(x.stat || x.id || x.key, x.value)).join('') + '</ul>' : '') +
        (set ? '<div class="eqh-set"><div class="eqh-set-h"><b>' + esc(set.name) + '</b><span>目前角色穿 ' + n + ' 件</span></div>' +
          '<p class="' + (n >= 2 ? 'on' : '') + '"><em>2</em>' + esc(setEffectText(set.two)) + '</p><p class="' + (n >= 4 ? 'on' : '') + '"><em>4</em>' + esc(setEffectText(set.four)) + '</p></div>' : '') +
        acts + '</div>';
    };
    Object.keys(eq).forEach(k => { const it = items[eq[k]]; if (it) holdDetail[it.id] = holdHTML(it, equippedIndex[it.id] || { charId: selected }, char); });   // 身上的裝備常按也能看(不受背包篩選影響)
    const renderIcon = it => {
      const where=equippedIndex[it.id], owner=where&&D.charById[where.charId];
      holdDetail[it.id] = holdHTML(it, where, owner);
      const face = where && owner && UI.hasArt && UI.hasArt(owner) ? '<i class="eqv2-icon-face" style="' + UI.faceBg(owner, 2.4, 1, 0.4) + '"></i>' : (where ? '<i class="eqv2-icon-face is-dot"></i>' : '');
      return '<button type="button" class="eqv2-icon r-' + esc(it.rarity) + (where ? ' worn' : '') + (it.locked ? ' locked' : '') + (where && where.charId===selected ? ' on-me' : '') + '" data-act="eqv2tap" data-uid="' + esc(it.id) + '" aria-label="' + esc(it.name||it.id) + '">' +
        (D.GearArt ? D.GearArt.img(it, '', 48) : '') + '<span class="eqv2-icon-rar">' + esc(it.rarity) + '</span>' + face +
        (it.locked ? '<img class="eqv2-icon-lock" src="assets/ui/kit/lock.webp" alt="" draggable="false">' : '') + '</button>';
    };
    let inventory = '';
    if (!inv.length) inventory='<div class="eqv2-empty"><span>✧</span><b>沒有符合條件的裝備</b><small>可清除篩選，或取得更多裝備。</small></div>';
    else if (gearPrefs.groupBySet) {
      const groups=Object.create(null);
      inv.forEach(it=>{const id=it.setId&&V.SETS[it.setId]?it.setId:'none';(groups[id]=groups[id]||[]).push(it);});
      const order=Object.keys(V.SETS).concat('none').filter(id=>groups[id]);
      inventory='<div class="eqv2-groups">' + order.map(id=>'<section class="eqv2-set-group"><div class="eqv2-set-group-head"><b>' + esc(id==='none'?'無套裝':V.SETS[id].name) + '</b><span>' + groups[id].length + ' 件</span></div><div class="eqv2-inventory eqv2-icons">' + groups[id].map(renderIcon).join('') + '</div></section>').join('') + '</div>';
    } else inventory='<div class="eqv2-inventory eqv2-icons">' + inv.map(renderIcon).join('') + '</div>';
    if (inv.length) inventory = '<p class="eqv2-icon-hint">點一下：穿給目前角色 ・ 常按：看屬性、鎖定、分解</p>' + inventory;
    const inventorySection = '<section class="eqv2-panel"><div class="eqv2-section-head"><b>裝備收藏</b><span>' + inv.length + ' / ' + inventoryStatus.count + ' 件</span></div>' +
      '<details class="eqv2-filters"' + (gearPrefs.rarity||gearPrefs.setId||gearPrefs.locked||gearPrefs.unworn ? ' open' : '') + '><summary>篩選／排序' + (gearPrefs.rarity||gearPrefs.setId||gearPrefs.locked||gearPrefs.unworn ? '（使用中）' : '') + '</summary>' + sortControls + rarityControls + setControls + toggleControls + '</details>' + trimNotice + warning + salvageControls + inventory + '</section>';
    const migrationBanner = v2On ? '' :
      '<section class="eqv2-migration-callout"><div><b>✧ 首次啟用裝備穿戴</b><p>目前舊版裝備資料仍在安全預覽模式，因此穿戴按鈕尚未開放。先檢查轉換內容，確認後系統會備份舊背包、穿戴紀錄與強化等級，再啟用正式穿戴。</p></div><button class="btn gold" data-act="eqv2preview">檢查並啟用</button></section>';
    screen.innerHTML = UI.top('裝備工坊') + '<div class="scroll eqv2-scroll">' +
      migrationBanner +
      '<section class="eqv2-panel"><div class="eqv2-section-head"><b>選擇角色</b><span>' + ids.length + ' 位出戰角色</span></div><div class="eqv2-char-row">' + (tabs || '<span class="sub">尚無可選角色</span>') + '</div></section>' +
      '<section class="eqv2-panel eqv2-character-panel"><div class="eqv2-section-head"><b>' + (char ? esc(char.name) : '角色') + '・裝備配置</b><span>6 SLOTS</span></div>' +
      '<div class="eqv2-character-stage"><div class="eqv2-character-art" style="' + (artSrc ? 'background-image:url(&quot;' + esc(artSrc) + '&quot;);background-position:' + esc(artPos) : '') + '">' + (!artSrc ? '<span>' + esc((char && char.name || '✧').slice(0,1)) + '</span>' : '') + '</div>' +
      '<div class="eqv2-character-aura"></div><div class="eqv2-orbit-slots">' + slots + '</div></div>' +
      '<div class="eqv2-footnote">點一下：更換裝備 ・ 常按：看屬性</div></section>' +
      effectSummary +
      setProgress +
      inventorySetProgress +
      optimizerControls +
      inventorySection +
      '<section class="eqv2-panel eqv2-migration"><div class="eqv2-section-head"><b>裝備資料狀態</b><span class="eqv2-safe">安全預覽</span></div>' +
      '<p>' + (v2On ? '此存檔已經有 V2 裝備資料。' : '目前先以安全預覽呈現裝備資料；正式穿戴功能需待 V2 存檔遷移驗證完成後啟用。') + '</p>' +
      (err ? '<small class="eqv2-error">' + esc(err) + '</small>' : '') +
      '<div class="row"><button class="btn gold" data-act="eqv2preview">查看轉換預覽</button><button class="btn" data-act="eqv2legacy">舊版裝備庫</button></div></section>' +
      '</div>';
  }
  let pickerOv = null;
  function showGearPicker(slotId) {
    const slot = V.SLOTS.find(x => x.id === slotId);
    if (!slot) return;
    let ps;
    try { ps = previewSave(); } catch (e) { return UI.toast('目前無法讀取裝備清單'); }
    const gear = ps && ps.gear, items = gear && gear.items || {};
    const equipped = V.equippedIndex(gear || {});
    const choices = Object.values(items).filter(it => it && it.slot === slotId)
      .sort((a,b) => (V.RARITY[b.rarity] || 0) - (V.RARITY[a.rarity] || 0));
    pendingGearId = null;
    const cards = choices.length ? choices.map(it => {
      const where = equipped[it.id], owner = where && D.charById[where.charId];
      const state = where ? '穿戴中・' + (owner ? owner.name : where.charId) : '背包可用';
      return '<button type="button" class="eqv2-pick-card r-' + esc(it.rarity || 'R') + '" data-act="eqv2inspect" data-uid="' + esc(it.id) + '" data-slot="' + esc(slotId) + '">' +
        '<span class="eqv2-pick-icon">' + (D.GearArt ? D.GearArt.img(it, '', 48) : esc(slot.icon)) + '</span><i>' + rarityLabel(it.rarity) + '</i><b>' + esc(it.name || it.legacyId || it.id) + '</b>' +
        '<small>' + esc(state) + '</small><small>' + esc(statText(it.mainStat)) + '</small>' +
        (it.locked ? '<em>已鎖定</em>' : '<em>查看詳情 ›</em>') + '</button>';
    }).join('') : '<div class="eqv2-pick-empty"><span>✧</span><b>目前沒有符合此部位的裝備</b><small>取得裝備後會顯示在這裡。</small></div>';
    const pickerOverlay = pickerOv = UI.sheet('<div class="eqv2-picker"><h3>選擇' + esc(slot.name) + '</h3><p>目前角色：' + esc((D.charById[selected] || {}).name || '角色') + '。選擇裝備查看詳細能力。</p>' +
      '<div class="eqv2-picker-grid">' + cards + '</div><div id="eqv2-item-detail" class="eqv2-item-detail"><span>✧</span><b>尚未選擇裝備</b><small>點擊上方裝備卡片查看主屬性與穿戴狀態。</small></div>' +
      '<div class="eqv2-picker-actions"><button class="btn" data-act="closeov">返回</button>' +
      (v2Live() ? '<button class="btn gold" data-act="eqv2confirm" disabled>確認穿戴</button>' : '<button class="btn gold" data-act="eqv2preview">先檢查並啟用穿戴</button>') +
      '</div></div>');
    const pickerSheet = pickerOverlay && pickerOverlay.querySelector('.sheet');
    if (pickerSheet) pickerSheet.classList.add('eqv2-picker-sheet');
  }
  let holdDetail = Object.create(null);
  let holdOv = null;
  function closeHold() { if (holdOv) { const o = holdOv; holdOv = null; UI.close(o); } }
  function showHold(uid) {
    const html = holdDetail[uid];
    if (!html) return;
    closeHold();
    holdOv = UI.sheet('<div class="eqv2-hold">' + html + '</div>', () => { holdOv = null; });
  }
  (function installLongPress() {
    if (window.__eqv2Hold) return; window.__eqv2Hold = true;
    const HOLD_SEL = '.eqv2-icon, .eqv2-orbit-slot[data-uid]';
    let timer = 0, fired = false, sx = 0, sy = 0;
    const clear = () => { clearTimeout(timer); timer = 0; };
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest(HOLD_SEL);
      fired = false; clear();
      if (!b) return;
      sx = e.clientX; sy = e.clientY;
      timer = setTimeout(() => { timer = 0; fired = true; b.classList.add('held'); setTimeout(() => b.classList.remove('held'), 250); try { navigator.vibrate && navigator.vibrate(12); } catch (_) {} showHold(b.dataset.uid); }, 430);
    }, true);
    document.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clear(); }, true);
    ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, clear, true));
    document.addEventListener('click', e => { if (fired && e.target.closest && e.target.closest(HOLD_SEL)) { e.preventDefault(); e.stopPropagation(); } fired = false; }, true);
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(HOLD_SEL)) e.preventDefault(); }, true);
  })();
  function inspectGearItem(uid) {
    let ps;
    try { ps = previewSave(); } catch (e) { return; }
    const it = ps && ps.gear && ps.gear.items && ps.gear.items[uid];
    if (!it) return;
    pendingGearId = uid;
    const where = V.equippedIndex(ps.gear)[uid], owner = where && D.charById[where.charId];
    const detail = document.getElementById('eqv2-item-detail');
    if (detail) detail.innerHTML = (D.GearArt ? D.GearArt.img(it, '', 72) : '') + '<span class="eqv2-detail-rarity">' + rarityLabel(it.rarity) + '</span><b>' + esc(it.name || it.legacyId || it.id) + '</b>' +
      '<small>部位：' + esc(slotName(it.slot)) + ' ・ ' + (where ? '目前穿戴：' + esc(owner && owner.name || where.charId) : '尚未穿戴') + '</small>' +
      '<div class="eqv2-detail-stats"><div><small>主屬性</small><strong>' + esc(statText(it.mainStat)) + '</strong></div>' +
      '<div><small>副屬性</small><strong>' + esc(subStatText(it.subStats || it.substats)) + '</strong></div></div>' +
      (it.locked ? '<em>此裝備已鎖定，無法穿戴。</em>' : !v2Live() ? '<em>目前是安全預覽。請先按「檢查並啟用穿戴」，確認備份與轉換內容後即可穿戴。</em>' : '');
    const confirm = document.querySelector('#layer [data-act="eqv2confirm"]');
    if (confirm) confirm.disabled = !!it.locked || !v2Live();
    document.querySelectorAll('#layer .eqv2-pick-card').forEach(card => card.classList.toggle('selected', card.getAttribute('data-uid') === uid));
  }
  function showPreview() {
    let p;
    try { p = V.migratePreview(G.s, EQ.ITEMS, EQ.ENH); }
    catch (e) { UI.toast('目前無法產生裝備預覽'); return; }
    const r = p.report || {}, f = r.refund || {};
    const released = (r.released || []).length;
    const warnings = (r.warnings || []).concat(f.warnings || []);
    const canCommit = !p.alreadyMigrated && warnings.length === 0;
    const warningHtml = warnings.length
      ? '<div class="eqv2-preview-note"><b>目前不能安全轉換：</b><br>' + warnings.map(x => esc(x)).join('<br>') + '</div>'
      : '<p class="eqv2-preview-note">正式轉換會先在存檔內保存舊背包、舊穿戴與強化紀錄備份，再一次寫入 V2。若資料檢查有警告，系統會阻止轉換。</p>';
    const html = '<div class="eqv2-preview"><span class="eqv2-kicker">SAFE MIGRATION PREVIEW</span><h3>裝備轉換預覽</h3>' +
      '<p>這是目前存檔的試算結果；尚未寫入任何資料。</p>' +
      '<div class="eqv2-preview-grid"><div><b>' + (r.created || 0) + '</b><small>預計建立裝備</small></div><div><b>' + (r.equipped || 0) + '</b><small>預計保留穿戴</small></div><div><b>' + released + '</b><small>需解除異常欄位</small></div><div><b>' + (f.gold || 0).toLocaleString() + '</b><small>預計補償金幣</small></div></div>' +
      warningHtml +
      '<div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn" data-act="closeov">先不要</button>' +
      (canCommit ? '<button class="btn gold" data-act="eqv2migrate">確認轉換並備份</button>' : '') + '</div></div>';
    UI.sheet(html);
  }
  function v2Live() { return !!(G.s.gear && G.s.gear.version >= V.version); }
  function mount() {
    const style = document.createElement('style');
    style.textContent = '.eqv2-page-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:7px 14px 3px;padding:4px;border:1px solid rgba(214,209,223,.25);border-radius:13px;background:linear-gradient(135deg,rgba(46,32,69,.96),rgba(26,18,40,.96));box-shadow:inset 0 1px rgba(255,255,255,.05)}.eqv2-page-tabs button{min-width:0;padding:10px 7px;border:1px solid transparent;border-radius:9px;color:#d6caec;font-size:12px;font-weight:800;letter-spacing:.04em;background:transparent}.eqv2-page-tabs button.on{color:#3d3151;border-color:rgba(255,241,208,.7);background:linear-gradient(180deg,#f8f5fe,#c9c4d2);box-shadow:0 3px 10px rgba(205,200,214,.2)}#s-gear .eqv2-page-tabs{margin-top:7px}#s-gear .eqv2-scroll{padding:12px 14px 30px;box-sizing:border-box}#s-gear .eqv2-hero{display:flex;align-items:center;justify-content:space-between;padding:18px 18px;margin:8px 0 12px;border:1px solid rgba(215,209,225,.34);border-radius:18px;background:radial-gradient(circle at 88% 12%,rgba(171,132,237,.2),transparent 42%),linear-gradient(135deg,rgba(44,29,70,.96),rgba(24,16,38,.98));box-shadow:inset 0 1px rgba(255,255,255,.06),0 10px 28px rgba(0,0,0,.22)}#s-gear .eqv2-kicker{font-size:9px;letter-spacing:.2em;color:#d6d1df}#s-gear .eqv2-hero h2{margin:5px 0;font-size:22px;letter-spacing:.12em;color:#f6f3fc}#s-gear .eqv2-hero p,#s-gear .eqv2-migration p{margin:4px 0 0;color:#d4c9e6;font-size:12px}#s-gear .eqv2-seal{font-size:38px;color:#dad5e2;text-shadow:0 0 18px rgba(220,215,230,.5)}#s-gear .eqv2-panel{margin:10px 0;padding:14px;border:1px solid rgba(191,187,198,.2);border-radius:15px;background:linear-gradient(145deg,rgba(48,36,69,.88),rgba(30,22,43,.96));box-shadow:0 8px 20px rgba(0,0,0,.16)}#s-gear .eqv2-section-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:11px;color:#eee1c5;font-size:13px}#s-gear .eqv2-section-head span{font-size:10px;color:#beb1d4;letter-spacing:.08em}#s-gear .eqv2-char-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;overflow:visible;padding:2px 0 4px}#s-gear .eqv2-char{min-width:0;width:100%;padding:4px 4px 7px;border:1px solid rgba(212,208,218,.3);border-radius:12px;background:linear-gradient(155deg,rgba(78,60,110,.86),rgba(27,18,43,.96));color:#f1e2c8;display:flex;flex-direction:column;align-items:stretch;gap:4px;overflow:hidden;box-shadow:inset 0 1px rgba(255,255,255,.08)}#s-gear .eqv2-char.on{border:2px solid #e9e5f1;padding:3px 3px 6px;background:linear-gradient(160deg,rgba(132,104,181,.95),rgba(46,32,71,.98));box-shadow:0 0 0 1px rgba(250,247,255,.25),0 0 13px rgba(224,218,233,.28)}#s-gear .eqv2-char-art{position:relative;display:block;width:100%;aspect-ratio:3/4.15;border-radius:8px;overflow:hidden;background-color:#281d3a;background-image:linear-gradient(145deg,#675783,#261c38);background-size:cover;background-repeat:no-repeat;background-position:center top}#s-gear .eqv2-char-art:after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(180deg,transparent,rgba(21,13,34,.82));pointer-events:none}#s-gear .eqv2-char-fallback{position:absolute;inset:0;display:grid;place-items:center;color:#ebe7f1;font-size:28px;font-weight:900}#s-gear .eqv2-char-rarity{position:absolute;z-index:2;left:4px;top:4px;padding:2px 4px;border-radius:5px;background:rgba(36,24,58,.88);border:1px solid rgba(238,233,245,.8);color:#f7f2ff;font-size:9px;font-style:normal;font-weight:900}#s-gear .eqv2-char-current{position:absolute;z-index:2;right:3px;top:4px;padding:2px 4px;border-radius:5px;background:#ebe7f2;color:#37294e;font-size:8px;font-style:normal;font-weight:900}#s-gear .eqv2-char-name{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:clamp(9px,2.5vw,12px);line-height:1.2;text-align:center;color:#fff0d7}#s-gear .eqv2-char-level{display:block;text-align:center;color:#dcd0f3;font-size:9px;line-height:1}#s-gear .eqv2-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#s-gear .eqv2-slot{min-width:0;display:flex;align-items:center;gap:9px;padding:10px 8px;border:1px solid rgba(211,194,240,.18);border-radius:12px;background:rgba(19,14,28,.48)}#s-gear .eqv2-slot.filled{border-color:rgba(211,206,219,.48)}#s-gear .eqv2-slot-icon{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;border-radius:10px;background:rgba(165,136,215,.13);color:#e2deea;font-size:19px}#s-gear .eqv2-slot-copy{min-width:0;display:flex;flex-direction:column;gap:3px}#s-gear .eqv2-slot-copy b{font-size:11px;color:#e0d2f8}#s-gear .eqv2-slot-copy strong{font-size:12px;color:#f3e5c5;overflow-wrap:anywhere}#s-gear .eqv2-slot-copy small{font-size:9px;line-height:1.4;color:#bfb6d0;overflow-wrap:anywhere}#s-gear .eqv2-slot-mark{margin-left:auto;color:#b9b5c0}#s-gear .eqv2-footnote{text-align:center;color:#a69abb;font-size:10px;margin-top:10px;letter-spacing:.08em}#s-gear .eqv2-set-note{margin:-3px 0 10px;color:#bfb6d0;font-size:10px;line-height:1.5}#s-gear .eqv2-acq-guide{margin:0 0 12px;padding:10px;border:1px solid rgba(216,211,225,.28);border-radius:10px;background:linear-gradient(135deg,rgba(109,86,148,.2),rgba(25,18,39,.55))}#s-gear .eqv2-acq-guide>b{display:block;margin-bottom:6px;color:#e7e3ef;font-size:11px}#s-gear .eqv2-acq-guide p{margin:4px 0;color:#e1d8f0;font-size:10px;line-height:1.55}#s-gear .eqv2-acq-guide small{display:block;margin-top:6px;color:#bfb6d0;font-size:9px;line-height:1.5}#s-gear .eqv2-acq-guide.pending{border-color:rgba(223,217,233,.48);background:linear-gradient(135deg,rgba(124,82,62,.22),rgba(25,18,39,.6))}#s-gear .eqv2-acq-guide.pending>b{color:#f0ebfa}#s-gear .eqv2-set-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#s-gear .eqv2-set-card{min-width:0;padding:10px;border:1px solid rgba(211,194,240,.2);border-radius:11px;background:rgba(19,14,28,.48);display:flex;flex-direction:column;gap:7px}#s-gear .eqv2-set-title{display:flex;justify-content:space-between;gap:6px;align-items:center}#s-gear .eqv2-set-title b{font-size:11px;color:#f0e2c4}#s-gear .eqv2-set-title strong{font-size:10px;color:#d8d3e1}#s-gear .eqv2-set-dots{display:flex;gap:4px}#s-gear .eqv2-set-dots i{width:9px;height:5px;border-radius:5px;background:rgba(211,194,240,.2)}#s-gear .eqv2-set-dots i.filled{background:#d8d3e1;box-shadow:0 0 7px rgba(216,211,225,.35)}#s-gear .eqv2-set-card small{font-size:9px;line-height:1.45;color:#bfb6d0}#s-gear .eqv2-set-card small.met{color:#dad6e1}#s-gear .eqv2-inventory{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#s-gear .eqv2-item{display:flex;flex-direction:column;gap:4px;min-width:0;padding:10px;border:1px solid rgba(211,194,240,.18);border-radius:11px;background:rgba(19,14,28,.5)}#s-gear .eqv2-item b{font-size:12px;color:#f0e2c4}#s-gear .eqv2-item small{font-size:9px;line-height:1.35;color:#bfb6d0;overflow-wrap:anywhere}#s-gear .eqv2-item-rar{align-self:flex-start;padding:2px 6px;border-radius:5px;background:rgba(199,194,207,.14);color:#d8d3e1;font-size:9px}#s-gear .eqv2-item-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}#s-gear .eqv2-item-actions .btn{padding:6px 8px;font-size:10px;min-height:30px}#s-gear .eqv2-mini{align-self:flex-start;margin-top:4px;padding:4px 8px;border:1px solid rgba(214,209,223,.4);border-radius:7px;background:rgba(106,87,140,.3);color:#e8d6b8;font-size:10px}#s-gear .eqv2-empty{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:7px;padding:22px 10px;color:#e0d3f6;text-align:center}#s-gear .eqv2-empty span{font-size:26px;color:#d7d2e0}#s-gear .eqv2-empty b{font-size:12px}#s-gear .eqv2-empty small{font-size:10px;color:#b3a7c7}#s-gear .eqv2-safe{color:#b9d8bd!important}#s-gear .eqv2-migration .row{gap:8px;margin-top:12px;flex-wrap:wrap}#s-gear .eqv2-error{color:#ffb4a8}#layer .eqv2-preview{padding:6px 2px;color:#e7d9c3}#layer .eqv2-preview h3{margin:7px 0;font-size:18px;letter-spacing:.08em}#layer .eqv2-preview p{font-size:12px;line-height:1.65;color:#d2c5e7}#layer .eqv2-preview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0}#layer .eqv2-preview-grid div{padding:12px;border:1px solid rgba(208,203,215,.24);border-radius:10px;background:rgba(32,23,48,.7);display:flex;flex-direction:column;gap:4px}#layer .eqv2-preview-grid b{font-size:20px;color:#e3deeb}#layer .eqv2-preview-grid small{font-size:10px;color:#cdc1e1}#layer .eqv2-preview-note{padding:10px;border-left:2px solid #c6c1ce;background:rgba(175,170,184,.08)}@media(max-width:380px){#s-gear .eqv2-slots,#s-gear .eqv2-inventory,#s-gear .eqv2-set-grid{grid-template-columns:1fr}}';

    style.textContent += '#s-gear .eqv2-slot-empty{width:100%;text-align:left;color:inherit;cursor:pointer;transition:border-color .16s,background .16s}#s-gear .eqv2-slot-empty:active{border-color:#e6e2ee;background:rgba(118,94,161,.32)}#s-gear .eqv2-slot-cta{display:inline-flex;margin-top:3px;padding:4px 7px;border:1px solid rgba(216,211,225,.4);border-radius:7px;color:#e7e3ef;font-size:10px;background:rgba(121,97,164,.18)}.eqv2-picker{color:#e9dcc6}.eqv2-picker h3{margin:7px 0;font-size:19px;letter-spacing:.08em;color:#f5f2fa}.eqv2-picker>p{margin:0 0 12px;color:#d2c5e7;font-size:11px}.eqv2-picker-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-height:min(58vh,520px);overflow:auto;padding:2px}.eqv2-pick-card{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;gap:5px;padding:9px 5px;border:1px solid rgba(212,208,218,.3);border-radius:11px;background:linear-gradient(155deg,rgba(78,60,110,.86),rgba(27,18,43,.96));color:#f1e2c8;text-align:center}.eqv2-pick-card:disabled{opacity:.52;filter:saturate(.65)}.eqv2-pick-icon{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:rgba(165,136,215,.16);color:#e6e2ee;font-size:22px}.eqv2-pick-card>i{font-size:9px;font-style:normal;color:#e6e2ee}.eqv2-pick-card>b{width:100%;font-size:10px;line-height:1.35;overflow-wrap:anywhere;color:#fff0d7}.eqv2-pick-card>small{font-size:8px;line-height:1.35;color:#d2c5e7;overflow-wrap:anywhere}.eqv2-pick-card>em{font-size:8px;font-style:normal;color:#e7e3ef}.eqv2-pick-empty{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:7px;padding:24px 8px;text-align:center;color:#e0d3f6}.eqv2-pick-empty>span{font-size:26px;color:#d7d2e0}.eqv2-pick-empty>b{font-size:12px}.eqv2-pick-empty>small{font-size:10px;color:#b3a7c7}@media(max-width:380px){.eqv2-picker-grid{gap:5px}.eqv2-pick-card{padding:7px 3px}}';
    style.textContent += '#s-gear .eqv2-character-stage{position:relative;isolation:isolate;min-height:370px;overflow:hidden;border:1px solid rgba(210,206,218,.24);border-radius:16px;background:radial-gradient(ellipse at 50% 54%,rgba(121,94,168,.3),transparent 48%),linear-gradient(180deg,rgba(21,14,32,.75),rgba(35,24,53,.9))}#s-gear .eqv2-character-art{position:absolute;z-index:1;left:50%;bottom:0;transform:translateX(-50%);width:56%;height:94%;background-size:contain;background-repeat:no-repeat;background-position:center bottom;filter:drop-shadow(0 7px 18px rgba(0,0,0,.42))}#s-gear .eqv2-character-art>span{position:absolute;inset:15% 0 0;display:grid;place-items:center;font-size:84px;color:rgba(230,226,238,.35)}#s-gear .eqv2-character-aura{position:absolute;z-index:0;left:50%;bottom:8%;width:56%;height:48%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse,rgba(180,150,234,.22),transparent 70%);box-shadow:0 0 30px rgba(179,147,235,.12)}#s-gear .eqv2-orbit-slots{position:absolute;z-index:2;inset:10px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,minmax(0,1fr));gap:8px;pointer-events:none}#s-gear .eqv2-orbit-slot{pointer-events:auto;display:flex;align-items:center;gap:7px;min-width:0;max-width:46%;padding:8px 7px;border:1px solid rgba(212,208,218,.34);border-radius:12px;background:linear-gradient(145deg,rgba(44,32,64,.94),rgba(19,14,29,.92));color:#f1e2c8;text-align:left;box-shadow:0 5px 15px rgba(0,0,0,.3),inset 0 1px rgba(255,255,255,.06);backdrop-filter:blur(5px)}#s-gear .eqv2-orbit-slot:nth-child(odd){justify-self:start}#s-gear .eqv2-orbit-slot:nth-child(even){justify-self:end}#s-gear .eqv2-orbit-slot.pos-0,#s-gear .eqv2-orbit-slot.pos-1{align-self:start}#s-gear .eqv2-orbit-slot.pos-2,#s-gear .eqv2-orbit-slot.pos-3{align-self:center}#s-gear .eqv2-orbit-slot.pos-4,#s-gear .eqv2-orbit-slot.pos-5{align-self:end}#s-gear .eqv2-orbit-slot.has-item{border-color:rgba(224,218,233,.68);background:linear-gradient(145deg,rgba(79,62,107,.96),rgba(27,19,41,.96))}#s-gear .eqv2-orbit-slot .eqv2-slot-icon{width:30px;height:30px;flex:0 0 30px;font-size:17px}#s-gear .eqv2-orbit-copy{display:flex;min-width:0;flex:1;flex-direction:column;gap:3px}#s-gear .eqv2-orbit-copy b{font-size:10px;color:#e9ddff}#s-gear .eqv2-orbit-copy strong{font-size:10px;line-height:1.25;color:#f9f5ff;overflow-wrap:anywhere}#s-gear .eqv2-orbit-copy small{font-size:8px;line-height:1.3;color:#d4c9e6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#s-gear .eqv2-orbit-copy em{font-size:9px;font-style:normal;color:#e5e0ed}#s-gear .eqv2-slot-mark{margin-left:auto;color:#e5e0ed;font-size:13px}#layer .eqv2-picker{color:#e9dcc6}#layer .eqv2-picker h3{margin:7px 0;font-size:19px;letter-spacing:.08em;color:#f5f2fa}#layer .eqv2-picker>p{margin:0 0 12px;color:#d2c5e7;font-size:11px}#layer .eqv2-picker-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-height:34vh;overflow:auto;padding:2px}#layer .eqv2-pick-card{display:flex;min-width:0;flex-direction:column;align-items:center;gap:5px;padding:9px 5px;border:1px solid rgba(212,208,218,.3);border-radius:11px;background:linear-gradient(155deg,rgba(78,60,110,.86),rgba(27,18,43,.96));color:#f1e2c8;text-align:center}#layer .eqv2-pick-card.selected{border-color:#f2edfa;box-shadow:0 0 0 1px rgba(242,237,250,.25),0 0 12px rgba(224,218,233,.2)}#layer .eqv2-pick-card>i{font-size:9px;font-style:normal;color:#e6e2ee}#layer .eqv2-pick-card>b{font-size:10px;line-height:1.3;overflow-wrap:anywhere}#layer .eqv2-pick-card>small{font-size:8px;line-height:1.3;color:#d2c5e7;overflow-wrap:anywhere}#layer .eqv2-pick-card>em{font-size:8px;font-style:normal;color:#e7e3ef}#layer .eqv2-item-detail{display:flex;flex-direction:column;gap:7px;margin-top:10px;padding:12px;border:1px solid rgba(216,211,225,.28);border-radius:12px;background:linear-gradient(145deg,rgba(50,37,72,.9),rgba(24,17,36,.96));color:#eee1c5}#layer .eqv2-item-detail>span{color:#e6e2ee;font-size:10px}#layer .eqv2-item-detail>b{font-size:14px;color:#f7f4fd}#layer .eqv2-item-detail>small{font-size:10px;color:#d2c5e7}#layer .eqv2-detail-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}#layer .eqv2-detail-stats>div{display:flex;flex-direction:column;gap:4px;padding:8px;border-radius:8px;background:rgba(14,10,21,.36)}#layer .eqv2-detail-stats small{font-size:9px;color:#d2c5e7}#layer .eqv2-detail-stats strong{font-size:10px;line-height:1.4;color:#ece9f1;overflow-wrap:anywhere}#layer .eqv2-item-detail>em{font-size:9px;color:#e6e2ee;font-style:normal}#layer .eqv2-picker-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}#layer .eqv2-picker-actions button:disabled{opacity:.42}@media(max-width:390px){#s-gear .eqv2-character-stage{min-height:340px}#s-gear .eqv2-character-art{width:60%;height:90%}#s-gear .eqv2-orbit-slots{inset:7px;gap:6px}#s-gear .eqv2-orbit-slot{max-width:48%;padding:7px 5px;gap:5px}#s-gear .eqv2-orbit-slot .eqv2-slot-icon{width:25px;height:25px;flex-basis:25px;font-size:15px}#s-gear .eqv2-orbit-copy b{font-size:9px}#s-gear .eqv2-orbit-copy strong{font-size:9px}#layer .eqv2-picker-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    style.textContent += '#layer .eqv2-picker-sheet{max-height:100%!important;min-height:0!important;display:flex;flex-direction:column;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-padding-bottom:20px}#layer .eqv2-picker-grid{max-height:none!important;overflow:visible!important;flex:0 0 auto;padding-bottom:6px}#layer .eqv2-item-detail{flex:0 0 auto}#layer .eqv2-picker-actions{position:sticky;bottom:-1px;z-index:5;flex:0 0 auto;padding:10px 0 calc(4px + env(safe-area-inset-bottom,0px));margin-top:10px;background:linear-gradient(180deg,rgba(39,28,60,0),rgba(39,28,60,.97) 28%);backdrop-filter:blur(8px)}#layer .eqv2-picker-actions button{min-height:42px}';
    style.textContent += '#s-gear .eqv2-migration-callout{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0;padding:13px;border:1px solid rgba(234,228,244,.58);border-radius:14px;background:linear-gradient(135deg,rgba(104,79,146,.9),rgba(38,26,60,.98));box-shadow:0 7px 18px rgba(0,0,0,.22),inset 0 1px rgba(255,255,255,.08)}#s-gear .eqv2-migration-callout>div{min-width:0;flex:1}#s-gear .eqv2-migration-callout b{color:#f5f0fd;font-size:12px}#s-gear .eqv2-migration-callout p{margin:5px 0 0;color:#eee4ff;font-size:10px;line-height:1.55}#s-gear .eqv2-migration-callout button{flex:0 0 auto;min-height:38px;padding:8px 12px;font-size:10px}@media(max-width:390px){#s-gear .eqv2-migration-callout{align-items:stretch;flex-direction:column}#s-gear .eqv2-migration-callout button{width:100%}}';
    style.textContent += '.eqv2-mini-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0}' +
      '.eqv2-mini-set{min-width:0;border:1px solid rgba(214,209,223,.3);border-radius:11px;background:rgba(27,16,45,.55);padding:0}' +
      '.eqv2-mini-bagline{display:none!important;color:#d2c5e7!important}.eqv2-mini-set summary b{display:flex;align-items:center;gap:3px}.eqv2-mini-set summary b .eqv2-mode-tag{flex:none;margin-left:2px}.eqv2-mini-n,.eqv2-mini-bag{flex:none}' +
      '@media (max-width:420px){.eqv2-mini-set summary{gap:4px;padding:6px}.eqv2-mini-art{width:22px;height:22px}.eqv2-mini-bag{display:none}.eqv2-mini-bagline{display:block!important}.eqv2-mini-set summary b{font-size:11.5px}}' +
      '.eqv2-mini-set[open]{border-color:rgba(233,228,241,.7)}' +
      '.eqv2-mini-set summary{list-style:none;display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:pointer;min-width:0}' +
      '.eqv2-mini-set summary::-webkit-details-marker{display:none}' +
      '.eqv2-mini-set summary b{flex:1;min-width:0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.eqv2-mini-art{width:26px;height:26px;border-radius:7px;flex:none}' +
      '.eqv2-mini-n{font-size:12px;font-weight:800;color:#e9dcff}.eqv2-mini-bag{font-size:9px;color:#d2c5e7;white-space:nowrap}' +
      '.eqv2-mini-set.two .eqv2-mini-n{color:#f5efff}.eqv2-mini-set.four{border-color:rgba(237,230,250,.75)}.eqv2-mini-set.four .eqv2-mini-n{color:#f7f3ff}' +
      '.eqv2-mini-set small{display:block;padding:0 10px 6px;font-size:11px;color:#e6dafc}.eqv2-mini-set small.met{color:#f7f2ff}' +
      '.eqv2-mini-acq{margin-top:4px}.eqv2-mini-acq>summary{cursor:pointer;font-size:12px;color:#ebe8f1;padding:4px 0}' +
      '.eqv2-sets-mini .eqv2-set-note{margin:2px 0 4px;font-size:10px}' +
      '.eqv2-mode-tag{font-style:normal;font-size:9px;margin-left:4px;padding:0 4px;border-radius:5px;background:rgba(194,159,255,.25);color:#e3d3ff;vertical-align:1px}';
    style.textContent += '.eqh{position:relative;padding:4px 2px 2px;text-align:left}.eqh-x{position:absolute!important;right:0!important;left:auto!important;top:-2px!important;z-index:3;width:30px;height:30px;border-radius:50%;border:1px solid rgba(233,228,241,.5);background:rgba(25,17,39,.7);color:#f7f4fd;font-size:14px;line-height:1}.eqh-head{display:flex;gap:12px;align-items:center;padding-right:30px}.eqh-head .gear-art{width:76px!important;height:76px!important;border-radius:14px;border:2px solid #c2a3f7;flex:none}.eqh.r-SR .gear-art{border-color:#b691f0}.eqh.r-SSR .gear-art{border-color:#f0c869}.eqh.r-UR .gear-art{border-color:#f5c86a;box-shadow:0 0 12px rgba(245,200,106,.45)}.eqh-title{display:flex;flex-direction:column;gap:3px;min-width:0}.eqh-rar{font-size:12px;color:#f7f4fd;display:flex;align-items:center;gap:3px}.eqh-rar .kit-gem{width:14px;height:14px}.eqh-title b{font-size:19px;color:#fff3cf;letter-spacing:.04em}.eqh-title small{font-size:12px;color:#dfcefc}.eqh-main{display:grid;grid-template-columns:1fr auto;align-items:center;margin:12px 0 6px;padding:9px 12px;border-radius:10px;background:linear-gradient(90deg,rgba(238,231,250,.18),rgba(238,231,250,.04));box-shadow:inset 0 0 0 1px rgba(238,231,250,.35)}.eqh-main span{color:#f7f4fd;font-size:13px}.eqh-main b{color:#f7f3ff;font-size:17px}.eqh-subs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}.eqh-subs li{display:flex;justify-content:space-between;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.05);font-size:12.5px}.eqh-subs li span{color:#e7d9ff}.eqh-subs li b{color:#fff;font-weight:700}.eqh-set{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(188,150,255,.08)}.eqh-set-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}.eqh-set-h b{color:#f7f2ff;font-size:13px}.eqh-set-h span{color:#dfcefc;font-size:11px}.eqh-set p{margin:3px 0;font-size:12px;line-height:1.45;color:#c4b1e5;display:flex;gap:6px}.eqh-set p.on{color:#f4eeff}.eqh-set p em{flex:none;font-style:normal;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:10px;font-weight:800;background:rgba(255,255,255,.08);color:#dfcefc}.eqh-set p.on em{background:#ede6fa;color:#38353c}.eqh-acts{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;margin:12px 8px 4px 0}.eqh-acts .btn{min-width:0!important;width:100%!important;padding-left:4px!important;padding-right:4px!important;white-space:nowrap}';
    style.textContent += '.eqv2-groups{display:flex!important;flex-wrap:wrap!important;gap:10px 8px!important;align-items:flex-start!important}html body #app#app#app#app#app#app #s-gear .eqv2-groups .eqv2-set-group{display:block!important;flex:0 0 auto!important;width:auto!important;min-width:92px!important;max-width:100%!important;grid-column:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important}.eqv2-groups .eqv2-set-group-head{display:flex!important;justify-content:space-between;gap:6px;margin:0 0 4px!important;font-size:11px;border:0!important;padding:0 2px!important}.eqv2-groups .eqv2-set-group-head b{font-size:11px;white-space:nowrap}.eqv2-groups .eqv2-set-group-head span{font-size:10px;opacity:.7;white-space:nowrap}html body #app#app#app#app#app#app #s-gear .eqv2-groups .eqv2-icons{display:flex!important;grid-template-columns:none!important;width:auto!important;flex-wrap:wrap;gap:6px!important;max-width:calc(100vw - 48px)}.eqv2-groups .eqv2-icon{width:54px;flex:0 0 54px}';
    style.textContent += '.eqv2-orbit-slot{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}.eqv2-orbit-slot.held{transform:scale(.97)}html body #app#app#app#app#app #s-gear .eqv2-orbit-copy small.eqv2-slot-stat{display:flex!important;flex-wrap:wrap!important;gap:0 6px!important;overflow:visible!important;max-height:none!important;-webkit-line-clamp:none!important;font-size:10px!important;line-height:1.35!important}#s-gear .eqv2-slot-stat span{white-space:nowrap}html body #app#app#app#app#app #s-gear .eqv2-footnote{color:#e4dcf5!important;opacity:1!important;font-size:11px!important;letter-spacing:.02em!important;text-align:center!important;padding:6px 56px 4px!important}';
    style.textContent += 'html body #app#app#app#app#app #layer .eqv2-picker{padding:4px 8px 2px!important;width:auto!important;max-width:100%!important;box-sizing:border-box!important}html body #app#app#app#app#app #layer .eqv2-picker>h3{margin:2px 0 4px!important}html body #app#app#app#app#app #layer .eqv2-pick-card{display:flex!important;flex-direction:column!important;align-items:center!important;gap:3px!important;padding:8px 6px!important}html body #app#app#app#app#app #layer .eqv2-pick-card .eqv2-pick-icon{height:auto!important;width:auto!important;line-height:0}html body #app#app#app#app#app #layer .eqv2-pick-card>i{position:static!important;display:flex!important;align-items:center;font-style:normal;margin:2px 0 0!important}html body #app#app#app#app#app #layer .eqv2-item-detail{margin-left:0!important;margin-right:0!important;width:auto!important;max-width:100%!important;box-sizing:border-box!important}html body #app#app#app#app#app #layer .eqv2-picker-actions{background:linear-gradient(180deg,rgba(58,37,104,0),rgba(58,37,104,.96) 45%)!important;-webkit-mask:linear-gradient(90deg,transparent,#000 8%,#000 88%,transparent);mask:linear-gradient(90deg,transparent,#000 8%,#000 88%,transparent);border:0!important;box-shadow:none!important;backdrop-filter:none!important;padding:8px 26px 4px 0!important;justify-content:center!important}html body #app#app#app#app#app #s-gear .eqv2-section-head{padding-right:8px!important}';
    style.textContent += '.eqv2-icons{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(56px,1fr))!important;gap:7px!important}.eqv2-icon{position:relative;aspect-ratio:1;padding:3px;border-radius:10px;border:1.5px solid rgba(209,195,235,.45);background:radial-gradient(circle at 50% 40%,rgba(111,87,151,.55),rgba(25,17,39,.9));display:grid;place-items:center;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation;transition:transform .12s}.eqv2-icon img:not(.eqv2-icon-lock),.eqv2-icon .gear-art{width:86%!important;height:86%!important;object-fit:contain;pointer-events:none}.eqv2-icon.r-R{border-color:#7aa7d8}.eqv2-icon.r-SR{border-color:#b691f0}.eqv2-icon.r-SSR{border-color:#f0c869}.eqv2-icon.r-UR{border-color:#ff9a6b;box-shadow:0 0 8px rgba(255,150,100,.45)}.eqv2-icon.worn{opacity:.78}.eqv2-icon.on-me{opacity:1;outline:2px solid #f7f3ff;outline-offset:1px}.eqv2-icon.held{transform:scale(.92)}.eqv2-icon:active{transform:scale(.95)}.eqv2-icon-rar{position:absolute;left:2px;bottom:1px;font:700 8px/1 sans-serif;color:#fff;padding:2px 3px;border-radius:4px;background:rgba(0,0,0,.55)}.eqv2-icon-face{position:absolute;right:-3px;top:-3px;width:20px;height:20px;border-radius:50%;border:1.5px solid #f7f3ff;background-color:#342e3e}.eqv2-icon-face.is-dot{width:10px;height:10px;background:#f7f3ff}.eqv2-icon-lock{position:absolute;left:1px;top:1px;width:14px;height:14px}.eqv2-icon-hint{font-size:10px;color:#d2c5e7;margin:6px 2px}.eqv2-filters{margin:6px 0;border:1px solid rgba(212,208,218,.22);border-radius:10px;padding:4px 8px}.eqv2-filters>summary{font-size:11px;color:#ece9f2;padding:5px 0;cursor:pointer}.eqv2-hold{padding:6px 4px 2px}.eqv2-hold .eqv2-item{display:flex!important;flex-direction:column;align-items:center;text-align:center;gap:4px;width:100%;max-width:none;border:0!important;background:none!important;box-shadow:none!important;padding:0!important}.eqv2-hold .eqv2-item .gear-art{width:84px!important;height:84px!important}.eqv2-hold .eqv2-item>b{font-size:17px;color:#fff3cf}.eqv2-hold .eqv2-item>small{display:block;font-size:12px;line-height:1.55;color:#f0e7ff}.eqv2-hold .eqv2-item>small:nth-of-type(2){color:#f7f3ff;font-weight:700;font-size:13px}.eqv2-hold .eqv2-item-actions{display:flex!important;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px}.eqv2-hold .worn-tag{position:static!important;margin:0 auto}.eqv2-hold-close{display:block;margin:10px auto 0}.eqv2-set-group .eqv2-set-group-head{margin:8px 0 5px}';
    style.textContent += '.eqv2-filter-row{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:7px 0}.eqv2-filter-row>span{font-size:9px;color:#d2c5e7;min-width:40px}.eqv2-filter-chip{padding:6px 8px;border:1px solid rgba(212,208,218,.24);border-radius:8px;background:rgba(21,14,32,.55);color:#e1d8f0;font-size:9px}.eqv2-filter-chip.on{border-color:rgba(230,226,238,.8);background:rgba(114,91,154,.45);color:#f8f4ff}.eqv2-set-group{margin-top:10px}.eqv2-set-group-head{display:flex;justify-content:space-between;padding:7px 3px;color:#eae7f0;font-size:11px}.eqv2-set-group-head span{color:#bfb6d0}.eqv2-cap-warning{margin:8px 0;padding:9px;border:1px solid rgba(189,232,133,.45);border-radius:9px;background:rgba(125,66,47,.18);color:#d1f7f8;font-size:10px;line-height:1.5}.eqv2-salvage-row{padding-top:5px;border-top:1px solid rgba(211,194,240,.12)}.eqv2-optimizer .eqv2-item-actions{margin-top:8px}.eqv2-optimizer .eqv2-item-actions .btn{flex:1;min-width:0}.eqv2-inventory-progress .eqv2-set-grid{grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:380px){.eqv2-inventory-progress .eqv2-set-grid{grid-template-columns:1fr}.eqv2-filter-row>span{min-width:34px}}';
    document.head.appendChild(style);
  
    const screens = document.getElementById('screens'), nav = document.getElementById('nav');
    if (screens && !document.getElementById('s-gear')) {
      const section = document.createElement('section');
      section.className = 'screen has-nav'; section.id = 's-gear'; screens.appendChild(section);
    }
    // Gear is now a sub-page of Team, not a bottom navigation destination.
    const oldGearNav = nav && nav.querySelector('[data-to="gear"]');
    if (oldGearNav) oldGearNav.remove();
    const pageTabs = active => '<div class="eqv2-page-tabs" role="tablist" aria-label="編隊分頁">' +
      '<button type="button" role="tab" aria-selected="' + (active === 'team') + '" class="' + (active === 'team' ? 'on' : '') + '" data-act="eqv2pagetab" data-page="team">👥 角色編隊</button>' +
      '<button type="button" role="tab" aria-selected="' + (active === 'gear') + '" class="' + (active === 'gear' ? 'on' : '') + '" data-act="eqv2pagetab" data-page="gear">✦ 裝備管理</button></div>';
    const originalTeamRender = UI.RENDER.team;
    if (typeof originalTeamRender === 'function') UI.RENDER.team = function () {
      originalTeamRender();
      const root = document.getElementById('s-team'), top = root && root.querySelector('.topbar');
      if (top) top.insertAdjacentHTML('afterend', pageTabs('team'));
    };
    const originalGearRender = renderGear;
    UI.RENDER.gear = function () {
      originalGearRender();
      const root = document.getElementById('s-gear'), top = root && root.querySelector('.topbar');
      if (top) top.insertAdjacentHTML('afterend', pageTabs('gear'));
    };
    UI.ACT.eqv2pagetab = d => UI.go(d.page === 'gear' ? 'gear' : 'team');
    // Swipe left/right to move between the two sub-pages: Team (left tab) <-> Gear (right tab).
    // Ignored for drags that start on team slots (drag-to-reorder), form fields, dialogs, or horizontally scrollable strips.
    if (!window.__eqv2PageSwipe) {
      window.__eqv2PageSwipe = true;
      let sx = 0, sy = 0, st = 0, track = false, page = '';
      const activePage = () => {
        const s = document.querySelector('#screens .screen.on');
        return s && (s.id === 's-team' || s.id === 's-gear') ? s.id.slice(2) : '';
      };
      const blocked = el => {
        for (let n = el; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) {
          if (n.id === 'layer' || n.id === 'nav' || n.matches('input,textarea,select,.slot,.team-slot')) return true;
          const ox = getComputedStyle(n).overflowX;
          if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 4) return true;
        }
        return false;
      };
      document.addEventListener('touchstart', e => {
        page = activePage();
        track = !!page && e.touches.length === 1 && !blocked(e.target);
        if (track) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }
      }, { passive: true });
      // Claim clearly horizontal drags so the browser does not also run its own swipe-back/forward navigation.
      document.addEventListener('touchmove', e => {
        if (!track || !e.cancelable) return;
        const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) e.preventDefault();
      }, { passive: false });
      document.addEventListener('touchend', e => {
        if (!track) return;
        track = false;
        const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Date.now() - st > 700 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
        if (page === 'team' && dx < 0) UI.go('gear');
        else if (page === 'gear' && dx > 0) UI.go('team');
      }, { passive: true });
      document.addEventListener('touchcancel', () => { track = false; }, { passive: true });
    }
    UI.ACT.gearchar = (d) => { selected = d.id; UI.go('gear', true); };
    UI.ACT.eqv2preview = showPreview;
    UI.ACT.eqv2migrate = () => {
      if (v2Live()) return UI.toast('這份存檔已經是 V2，無需重複轉換');
      UI.dialog('確認轉換裝備存檔？', '系統會先檢查資料，並在同一份存檔內備份舊背包、穿戴紀錄與強化等級。轉換後裝備將改由 V2 管理；若檢查失敗，原存檔不會被修改。', [
        { t: '取消' },
        { t: '確認轉換', cls: 'danger', fn: () => {
          const result = V.commit(G.s, EQ.ITEMS, EQ.ENH);
          if (!result.ok) {
            const messages = {
              'invalid-gold-balance':'金幣資料異常，已阻止轉換。',
              'refund-exceeds-gold-cap':'補償金幣超過存檔上限，已阻止轉換。',
              'inconsistent-migration-markers':'存檔轉換標記不一致，需要先檢查存檔。',
              'invalid-save':'存檔結構不完整，已阻止轉換。',
              'inventory-exceeds-cap':'裝備數量超過安全上限，請先整理舊裝備再轉換。'
            };
            return UI.toast(messages[result.err] || ('轉換失敗：' + result.err));
          }
          G.save();
          const layer = document.getElementById('layer'); if (layer) layer.classList.remove('on');
          pendingGearId = null;
          rerenderGear();
          UI.updateRes && UI.updateRes();
          UI.toast('裝備資料已安全轉換，舊資料備份已保留');
        } }
      ]);
    };
    UI.ACT.eqv2pick = d => showGearPicker(d.slot);
    UI.ACT.eqv2inspect = d => inspectGearItem(d.uid);
    UI.ACT.eqv2confirm = () => {
      if (!pendingGearId || !v2Live()) return UI.toast('目前僅供安全預覽，尚未啟用正式遷移');
      const r = V.equip(G.s, selected, pendingGearId);
      if (!r.ok) return UI.toast('裝備失敗：' + r.err);
      G.s.gear = r.save.gear; G.save();
      if (pickerOv) { const o = pickerOv; pickerOv = null; UI.close(o); }
      pendingGearId = null; rerenderGear(); UI.toast('已為目前角色穿戴裝備');
    };
    UI.ACT.eqv2pickitem = d => {
      if (!v2Live()) return UI.toast('目前僅供安全預覽，尚未啟用正式遷移');
      const r = V.equip(G.s, selected, d.uid);
      if (!r.ok) return UI.toast('裝備失敗：' + r.err);
      G.s.gear = r.save.gear;
      G.save();
      const layer = document.getElementById('layer');
      if (layer) layer.classList.remove('on');
      rerenderGear();
      UI.toast('已為目前角色穿戴裝備');
    };

    UI.ACT.eqv2holdclose = () => closeHold();
    UI.ACT.eqv2holdswap = d => { closeHold(); showGearPicker(d.slot); };
    UI.ACT.eqv2tap = d => {
      if (!v2Live()) return showHold(d.uid);
      let ps; try { ps = previewSave(); } catch (e) { return; }
      const it = ps && ps.gear && ps.gear.items && ps.gear.items[d.uid];
      if (!it) return;
      if (it.locked) return UI.toast('這件已鎖定，常按可以看屬性或解鎖');
      const where = V.equippedIndex(ps.gear)[d.uid];
      if (where && where.charId === selected) return UI.toast('目前角色已經穿著這件');
      UI.ACT.eqv2equip(d);
    };
    UI.ACT.eqv2equip = d => {
      if (!v2Live()) return UI.toast('目前僅供安全預覽，尚未啟用正式遷移');
      const r = V.equip(G.s, selected, d.uid);
      if (!r.ok) return UI.toast('裝備失敗：' + r.err);
      G.s.gear = r.save.gear;
      closeHold(); G.save(); rerenderGear(); UI.toast('已更新裝備');
    };
    UI.ACT.eqv2unequip = d => {
      if (!v2Live()) return UI.toast('目前僅供安全預覽');
      const r = V.unequip(G.s, selected, d.slot);
      if (!r.ok) return UI.toast('卸下失敗：' + r.err);
      G.s.gear = r.save.gear;
      closeHold(); G.save(); rerenderGear(); UI.toast('已卸下裝備');
    };
    UI.ACT.eqv2lock = d => {
      if (!v2Live()) return UI.toast('目前僅供安全預覽');
      const r = V.setLocked(G.s, d.uid, d.locked === '1');
      if (!r.ok) return UI.toast('操作失敗：' + r.err);
      G.s.gear = r.save.gear;
      closeHold(); G.save(); rerenderGear(); UI.toast(r.locked ? '已鎖定裝備' : '已解除鎖定');
    };

    UI.ACT.eqv2dismissTrimNotice = () => { delete G.s.eqTrimNotice; G.save(); rerenderGear(); };
    UI.ACT.eqv2filter = d => {
      const key=d.k, value=d.v;
      if(key==='clear') gearPrefs=Object.assign({},DEFAULT_PREFS);
      else if(key==='sort') gearPrefs.sort=['rarity','newest','totalStat'].includes(value)?value:'rarity';
      else if(key==='rarity'||key==='setId') gearPrefs[key]=value;
      else if(key==='locked'||key==='unworn'||key==='groupBySet') gearPrefs[key]=value==='1';
      savePrefs(); rerenderGear();
    };
    UI.ACT.eqv2pref = d => {
      if(d.k==='preference') gearPrefs.preference=['output','survival','support'].includes(d.v)?d.v:'output';
      if(d.k==='autoMode') gearPrefs.autoMode=d.v==='1';
      if(d.k==='allowTakeFromOthers') gearPrefs.allowTakeFromOthers=d.v==='1';
      savePrefs(); rerenderGear();
    };
    function applyOptimization(result,label) {
      if(!result.ok) return UI.toast('最佳化失敗：'+result.err);
      if(!result.changes.length) return UI.toast('目前配置已是最佳化結果，沒有需要調整的部位');
      lastOptimization={beforeGear:result.beforeGear,afterGear:result.afterGear};
      G.s.gear=result.save.gear; G.save(); rerenderGear();
      const tr=t=>D.lang==='en'&&D.I18N?D.I18N.translate(t):t, names=Array.from(new Set(Object.values(result.sets||{}).flat().map(x=>tr(V.SETS[x.setId].name)+D.L(' '+x.pieces+' 件',' '+x.pieces+'-pc'))));
      const nm=names.slice(0,3).join(D.L('、',', '))+(names.length>3?'…':''); UI.toast(D.L(label+'完成，換了 '+result.changes.length+' 件'+(nm?'：'+nm:''),'Done: '+result.changes.length+' pieces changed'+(nm?' ('+nm+')':'')));
    }
    UI.ACT.eqv2optimize = () => {
      if(!v2Live()) return UI.toast('目前僅供安全預覽');
      const r=V.optimizeCharacter(G.s,selected,{mode:G.s.mode||'puzzle',preference:gearPrefs.preference,allowTakeFromOthers:gearPrefs.allowTakeFromOthers});
      applyOptimization(r,'目前角色配裝');
    };
    UI.ACT.eqv2optimizeteam = () => {
      if(!v2Live()) return UI.toast('目前僅供安全預覽');
      const ids=(G.s.team||[]).filter(id=>G.owned(id));
      const r=V.optimizeTeam(G.s,ids,{mode:G.s.mode||'puzzle',preference:gearPrefs.preference,allowTakeFromOthers:gearPrefs.allowTakeFromOthers});
      applyOptimization(r,'整隊配裝');
    };
    /* 換模式自動配裝(智慧配裝的開關,預設關):換到別的模式時,整隊重新配一次 */
    UI.onModeChange = () => {
      if(!gearPrefs.autoMode||!v2Live()) return;
      const r=V.optimizeTeam(G.s,(G.s.team||[]).filter(id=>G.owned(id)),{mode:G.s.mode||'puzzle',preference:gearPrefs.preference,allowTakeFromOthers:gearPrefs.allowTakeFromOthers});
      if(!r.ok||!r.changes.length) return;
      lastOptimization={beforeGear:r.beforeGear,afterGear:r.afterGear}; G.s.gear=r.save.gear; G.save();
      UI.toast(D.L('已換成這個模式的裝備（'+r.changes.length+' 件）','Gear switched for this mode ('+r.changes.length+' pieces)'));
    };
    UI.ACT.eqv2undo = () => {
      if(!lastOptimization) return UI.toast('沒有可復原的最佳化紀錄');
      const r=V.restoreOptimization(G.s,lastOptimization.beforeGear,lastOptimization.afterGear);
      if(!r.ok) { lastOptimization=null; rerenderGear(); return UI.toast('無法復原：最佳化後裝備已再次變更'); }
      G.s.gear=r.save.gear; G.save(); lastOptimization=null; rerenderGear();
      UI.toast('已復原最佳化前的整套穿戴紀錄');
    };
    UI.ACT.eqv2salvage = d => {
      if(!v2Live()) return UI.toast('目前僅供安全預覽');
      const rarity=d.rarity, eligible=V.listItems(G.s,{rarity,locked:false,equipped:false});
      const count=eligible.ok?eligible.items.filter(x=>V.SALVAGE[x.item.rarity]).length:0;
      if(!count) return UI.toast('沒有可分解的閒置 '+rarity+' 裝備');
      UI.dialog('批次分解 '+rarity+' 裝備？','將分解 '+count+' 件未上鎖、未穿戴裝備；穿戴中或鎖定的裝備會保留。',[
        {t:'取消'},{t:'確認分解',cls:'danger',fn:()=>{
          const result=V.salvageMany(G.s,{rarity});
          if(!result.ok) return UI.toast('分解失敗：'+result.err);
          G.s.gear=result.save.gear; G.s.gold=result.save.gold; G.s.leaf=result.save.leaf; G.save();
          UI.updateRes&&UI.updateRes(); rerenderGear();
          UI.toast('已分解 '+result.count+' 件，回收 '+(result.gold?'🪙 '+result.gold+' ':'')+(result.leaf?'🍃 '+result.leaf:''));
        }}
      ]);
    };
    UI.ACT.eqv2salvageone = d => {
      if(!v2Live()) return UI.toast('目前僅供安全預覽');
      const item=G.s.gear.items[d.uid]; if(!item) return UI.toast('找不到裝備');
      UI.dialog('確認分解裝備？',item.name+' 將永久消失。已鎖定或穿戴中的裝備不可分解。',[
        {t:'取消'},{t:'確認分解',cls:'danger',fn:()=>{
          closeHold();
          const result=V.salvageItem(G.s,d.uid);
          if(!result.ok) return UI.toast('分解失敗：'+result.err);
          G.s.gear=result.save.gear; G.s.gold=result.save.gold; G.s.leaf=result.save.leaf; G.save();
          UI.updateRes&&UI.updateRes(); rerenderGear(); UI.toast('已分解裝備');
        }}
      ]);
    };
    /* 裝備合成 */
    const fz={rarity:'SR',setId:'moonflower',slot:'head',grp:'core'};
    const GRP=[['core','通用',V.CORE_SET_IDS],['elem','元素',V.ELEM_SET_IDS],['style','流派',V.STYLE_SET_IDS],['puzzle','轉珠',V.MODE_SET_IDS.puzzle],['chain','連線',V.MODE_SET_IDS.chain],['tap','點消',V.MODE_SET_IDS.tap]];
    function fuseHTML(got) {
      const f=V.FUSION[fz.rarity], keep=q=>V.FUSION[q].to===q?{setId:fz.setId,slot:fz.slot}:null, have=q=>V.fusionStock(G.s,q,keep(q)).length, ok=have(fz.rarity)>=f.need&&G.s.gold>=f.gold;
      const chip=(k,v,label,on)=>'<button type="button" class="eqv2-filter-chip'+(on?' on':'')+'" data-act="eqv2fuseset" data-k="'+k+'" data-v="'+esc(v)+'">'+label+'</button>';
      return '<div class="eqv2-fuse"><h3 style="margin:0 0 4px">⚗ 裝備合成</h3><div class="sub">只會用掉沒上鎖、沒人穿的裝備，先用副屬性最差的。想留的請先上鎖。</div>'+
        (got?'<div class="eqv2-fuse-got r-'+esc(got.rarity)+'">'+(D.GearArt?D.GearArt.img(got,'',52):'')+'<div><b>'+esc(got.name)+'</b><small>'+esc(statRows(got))+'</small></div></div>':'')+
        '<div class="eqv2-fuse-t">① 拿什麼換</div><div class="eqv2-fuse-row">'+['R','SR','UR'].map(q=>chip('rarity',q,q+' ×'+V.FUSION[q].need+' → '+V.FUSION[q].to+'<small>有 '+have(q)+' 件</small>',fz.rarity===q)).join('')+'</div>'+
        '<div class="eqv2-fuse-t">② 想要的套裝</div><div class="eqv2-fuse-row">'+GRP.map(g=>chip('grp',g[0],g[1],fz.grp===g[0])).join('')+'</div>'+
        '<div class="eqv2-fuse-row three">'+GRP.find(g=>g[0]===fz.grp)[2].map(id=>chip('setId',id,esc(V.SETS[id].name),fz.setId===id)).join('')+'</div>'+
        '<div class="eqv2-fuse-note"><div>2 件：'+esc(UI.gearSetText?UI.gearSetText(fz.setId,2):'')+'</div><div>4 件：'+esc(UI.gearSetText?UI.gearSetText(fz.setId,4):'')+'</div></div>'+
        '<div class="eqv2-fuse-t">③ 部位</div><div class="eqv2-fuse-row three">'+V.SLOTS.map(x=>chip('slot',x.id,x.name,fz.slot===x.id)).join('')+'</div>'+
        '<button class="btn gold" style="width:100%;margin-top:12px" data-act="eqv2fusego" '+(ok?'':'disabled')+'>'+(have(fz.rarity)<f.need?'閒置的 '+fz.rarity+' 不夠（'+have(fz.rarity)+' / '+f.need+'）':'合成 '+f.to+'　🪙 '+f.gold)+'</button></div>';
    }
    const statRows=it=>{const n={hp:'生命',atk:'攻擊',def:'防禦',atkPct:'攻擊',hpPct:'生命',defPct:'防禦',critRate:'暴擊率',critDamage:'暴擊傷害',speed:'速度',effectHit:'效果命中',effectResist:'效果抵抗',energyRegen:'能量回復',healingBonus:'治療加成',reactDmg:'反應傷害'};
      return Object.keys(it.mainStat).map(k=>n[k]+' +'+it.mainStat[k]+'%').concat((it.subStats||[]).map(x=>n[x.stat]+' +'+x.value+'%')).join('・');};
    const fuseDraw=(el,got)=>{const sh=el&&el.closest&&el.closest('.sheet'); if(sh) sh.innerHTML=fuseHTML(got); else UI.sheet(fuseHTML(got));};
    UI.ACT.eqv2fuse = () => { if(!v2Live()) return UI.toast('目前僅供安全預覽'); UI.sheet(fuseHTML()); };
    UI.ACT.eqv2fuseset = (d,el) => { if(!['rarity','setId','slot','grp'].includes(d.k)) return; fz[d.k]=d.v; if(d.k==='grp') fz.setId=GRP.find(g=>g[0]===d.v)[2][0]; fuseDraw(el); D.sfx&&D.sfx('tap'); };
    UI.ACT.eqv2fusego = (d,el) => {
      const r=V.fuse(G.s,{rarity:fz.rarity,setId:fz.setId,slot:fz.slot});
      if(!r.ok) return UI.toast(r.err==='not-enough-gold'?'金幣不夠，需要 🪙 '+r.need:r.err==='not-enough-items'?'閒置的裝備不夠':'合成失敗：'+r.err);
      G.s.gear=r.save.gear; G.s.gold=r.save.gold; lastOptimization=null; G.save(); UI.updateRes&&UI.updateRes(); rerenderGear(); fuseDraw(el,r.item); D.sfx&&D.sfx('drop');
    };
    UI.ACT.eqv2legacy = () => UI.sheet(UI.bagHTML());
    if (UI.updateBadges) UI.updateBadges();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();