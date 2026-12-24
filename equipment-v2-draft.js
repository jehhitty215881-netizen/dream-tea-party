/* Dream Tea Party — Equipment System V2 integration draft
 * Isolated from the live game. No automatic save migration or combat hooks are installed.
 * See docs/equipment-v2-handoff.md before integrating.
 */
(function (root) {
  'use strict';
  const DC = root.DC = root.DC || {};
  if (DC.EquipV2Draft) return;

  const VERSION = 2;
  const MAX_ITEMS = 3000;
  const SALVAGE_WARNING_AT = 2700;
  const SLOTS = Object.freeze([
    { id: 'head', name: '頭飾', icon: '✧' },
    { id: 'necklace', name: '項鍊', icon: '◈' },
    { id: 'clothing', name: '服飾', icon: '♜' },
    { id: 'ring', name: '戒指', icon: '◇' },
    { id: 'earrings', name: '耳飾', icon: '❖' },
    { id: 'relic', name: '聖物', icon: '☼' }
  ]);
  const RARITY = Object.freeze({ R: 1, SR: 2, SSR: 3, UR: 4 });
  const SUBSTAT_COUNT = Object.freeze({ R: 1, SR: 2, SSR: 3, UR: 4 });
  const SUBSTAT_POOL = Object.freeze([
    'atkPct', 'hpPct', 'defPct', 'critRate', 'critDamage',
    'speed', 'effectHit', 'effectResist', 'energyRegen', 'healingBonus', 'reactDmg'
  ]);
  // 2026-12-21 反應傷害:元素反應的效果 +X%(elements.js 讀 statBonus().reactDmg)。數值是其他副屬性的 4 倍(4~12%)。
  const SUBSTAT_SCALE = Object.freeze({ reactDmg: 4 });
  // Equipment-only rarity table. Never merge this into character gacha CFG.rar / D.RAR.
  const DROP_RATES = Object.freeze({ UR: 0.02, SR: 0.12, R: 0.36 });
  const SETS = ({
    moonflower: {
      name: '月影花冠',
      two: { stat: 'critRate', value: 12, unit: '%' },
      four: { trigger: 'crit', effect: 'attackUp', value: 15, turns: 2, react: '觸發元素反應時也會觸發(自身攻擊 +15%,2 回合)' },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    },
    ember: {
      name: '赤焰茶晶',
      two: { stat: 'dotDamage', value: 30, unit: '%' },
      four: { trigger: 'dotTick', chance: 50, effect: 'bonusDotHit', value: 1, react: '玫焰、月漣的持續傷害 +15%' },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    },
    starmetal: {
      name: '星月秘銀',
      two: { stat: 'energyRegen', value: 20, unit: '%' },
      four: { trigger: 'ultimate', effect: 'speedUp', value: 30, turns: 2, react: '自身觸發的元素反應效果 +20%' },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    },
    rose: {
      name: '皇家薔薇',
      two: { stat: 'hpPct', value: 6, unit: '%' },
      four: { trigger: 'hitTaken', effect: 'shield', value: 4, basis: 'maxHpPct', react: '受到怪物的元素反應傷害 -30%' },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    },
    butterfly: {
      name: '幻蝶夢境',
      two: { stat: 'effectHit', value: 25, unit: '%' },
      four: { trigger: 'controlSuccess', effect: 'teamSpeedUp', value: 25, turns: 2, react: '糖封的易傷加倍(下一次受傷 +40%)' },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    },
    whiteTea: {
      name: '聖潔白茶',
      two: { stat: 'healingBonus', value: 15, unit: '%' },
      four: { trigger: 'healAlly', effect: 'targetDamageReduction', value: 10, turns: 1, react: '花香的回復 ×2' },
      // 2026-12-20: puzzle / chain / tap hooks live in the Puzzle engine (index.html, _crit/_teamHit/_whiteTea/_endTurn/cast).
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    }
  });
  /* 2026-12-20 模式專屬套裝:轉珠(puzzle)、連線(chain)、點消(tap)各 6 套,只在自己的模式生效。
   * 效果在 index.html 的 Puzzle 引擎(_modeSetMul / _modeSetApply)實作;two / four 的 text 是給介面看的說明。
   * kind:dmg 傷害倍率類、time 時間、heart 愛心、shield 破盾、taps 點擊次數、fever 狂熱。 */
  const MODE_SET_DEFS = {
    puzzle: [
      ['pzCombo', '連擊花環', '每多 1 連擊，自身傷害 +5%', '一手 6 連擊以上，自身傷害再 +45%'],
      ['pzTime', '時之沙漏', '轉珠時間 +0.5 秒', '轉珠時間再 +1 秒'],
      ['pzHeart', '心之守護', '自身回復力 +20%', '一手消 5 顆以上愛心：本回合受到傷害 -15%'],
      ['pzColor', '珠色共鳴', '自身攻擊 +12%', '自身顏色一組消 5 顆以上：自身傷害再 +40%'],
      ['pzShield', '破盾之刃', '對有盾的敵人傷害 +25%', '盾沒滿足時被擋掉的傷害少一半'],
      ['pzBoss', '首領獵手', '對首領傷害 +12%', '對首領傷害再 +40%']
    ],
    chain: [
      ['chTime', '連鎖延時', '連線時間 +0.5 秒', '連線時間再 +1 秒'],
      ['chLong', '長鏈之心', '這回合最長一條 ≥ 6 顆：自身傷害 +25%', '最長一條 ≥ 8 顆：自身傷害再 +45%'],
      ['chRhythm', '連打節奏', '這回合每連 1 次，自身傷害 +2.5%（最多 +40%）', '改成每次 +5%（最多 +90%）'],
      ['chHeart', '心鏈', '自身回復力 +20%', '一回合消 5 顆以上愛心：本回合受到傷害 -15%'],
      ['chFirst', '先發制人', '每一波前 2 回合，隊伍受到的攻擊傷害 -10%', '每一波前 2 回合，隊伍受到的攻擊傷害改成 -25%'],
      ['chBoss', '夢獵者', '對首領傷害 +12%', '對首領傷害再 +25%']
    ],
    tap: [
      ['tpBig', '疾點手套', '點到 5 顆以上的一組，自身傷害 +10%', '每一波可以多點 1 次'],
      ['tpFever', '狂熱節拍', 'FEVER 時自身傷害 +30%', 'FEVER 多 1 回合，而且少 1 連擊就能進入'],
      ['tpCombo', '連點迴旋', '每多 1 連擊，自身傷害 +3%', '10 連擊以上，自身傷害再 +45%'],
      ['tpHeart', '甜心點點', '自身回復力 +20%', '一次點掉 5 顆以上愛心：本回合受到傷害 -15%'],
      ['tpRage', '逆境之刃', '隊伍沒有滿血時，自身傷害 +15%', '隊伍沒有滿血時，自身傷害再 +30%'],
      ['tpBoss', '星墜獵手', '對首領傷害 +12%', '對首領傷害再 +15%']
    ]
  };
  const CORE_SET_IDS = Object.freeze(Object.keys(SETS));
  const MODE_SETS = {};
  Object.keys(MODE_SET_DEFS).forEach(mode => MODE_SET_DEFS[mode].forEach(([id, name, two, four]) => {
    const support = { puzzle: [false, false], chain: [false, false], tap: [false, false], auto: [false, false] };
    support[mode] = [true, true];
    MODE_SETS[id] = Object.freeze({ name, mode, two: { text: two }, four: { text: four }, support });
  }));
  Object.assign(SETS, MODE_SETS);
  const MODE_SET_IDS = Object.freeze(Object.fromEntries(Object.keys(MODE_SET_DEFS).map(m => [m, MODE_SET_DEFS[m].map(x => x[0])])));
  /* 2026-12-21 元素套裝:每個元素一套,四種模式都有效。效果在 elements.js 實作。
   * 2 件:穿的人如果是這個元素,自身傷害 +15%。4 件:穿的人觸發、而且有這個元素參與的反應,效果 +40%。 */
  const ELEM_SET_DEFS = [
    ['elFire', 'fire', '熾焰紅茶', '炎'], ['elWater', 'water', '潮汐花瓷', '潮'], ['elThunder', 'thunder', '月雷銀鈴', '雷'],
    ['elWind', 'wind', '夢風羽扇', '風'], ['elIce', 'ice', '冰糖霜晶', '霜'], ['elGrass', 'grass', '花語香囊', '花']
  ];
  const ELEM_SETS = {};
  ELEM_SET_DEFS.forEach(([id, el, name, zh]) => {
    ELEM_SETS[id] = Object.freeze({ name, el,
      two: { text: el === 'grass' ? '自身回復力 +20%；穿的人是花元素時，自身傷害再 +20%' : `穿的人是${zh}元素時，自身傷害 +20%` },
      four: { text: `自身觸發、有${zh}參與的元素反應效果 +80%，觸發時全隊下回合攻擊 +10%` },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] } });
  });
  Object.assign(SETS, ELEM_SETS);
  const ELEM_SET_IDS = Object.freeze(ELEM_SET_DEFS.map(x => x[0]));
  /* 2026-12-24 流派套裝:四種模式都有效,戰鬥效果在 styles.js 實作(數值在 DC.STYLE_CFG.set)。 */
  const STYLE_SET_DEFS = [
    ['stShield', '荊棘茶盾', '自身給的護盾、減傷 +20%', '有護盾或減傷時，自身傷害 +30%'],
    ['stSummon', '布偶劇場', '召喚物威力 +40%；連線、點消：會召喚的角色每回合多打一次（自身攻擊 25%，轉珠 5%）', '帶一隻茶會布偶，每回合攻擊一次（自身攻擊 50%，轉珠 10%），誰穿都有'],
    ['stChase', '星塵回聲', '星月追擊、應援追擊的威力 +30%', '每次出手後多追一下（威力 25%）']
  ];
  const STYLE_SETS = {};
  STYLE_SET_DEFS.forEach(([id, name, two, four]) => {
    STYLE_SETS[id] = Object.freeze({ name, style: id, two: { text: two }, four: { text: four },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] } });
  });
  Object.assign(SETS, STYLE_SETS);
  const STYLE_SET_IDS = Object.freeze(STYLE_SET_DEFS.map(x => x[0]));
  const LEGACY_SLOT_MAP = Object.freeze({ w: 'ring', a: 'clothing', x: 'necklace', r1: 'earrings', r2: 'relic' });
  const LEGACY_TYPE_MAP = Object.freeze({ w: 'ring', a: 'clothing', x: 'necklace' });
  const OLD_SLOT_ORDER = Object.freeze(['w', 'a', 'x', 'r1', 'r2']);

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function hash32(input) {
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /* Same algorithm as the game's own mulberry32 (index.html). Use DC.mulberry32 when present so there is a single source. */
  function mulberry32Local(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seeded(seed) { return (typeof DC.mulberry32 === 'function' ? DC.mulberry32 : mulberry32Local)(seed); }
  function substatCount(rarity) { return SUBSTAT_COUNT[rarity] || 0; }
  // Substats are percentage-point values; statBonus converts them to ratios once.
  // Ranges are intentionally narrow and rarity-scaled to stay below the legacy main-stat scale.
  const SUBSTAT_ROLL_RANGE = Object.freeze({
    R: Object.freeze([1.0, 1.5]),
    SR: Object.freeze([1.5, 2.0]),
    SSR: Object.freeze([2.0, 2.5]),
    UR: Object.freeze([2.5, 3.0])
  });
  function rollSubstats(rarity, seed, exclude) {
    const pool = SUBSTAT_POOL.filter(k => !(exclude || []).includes(k));
    const rng = seeded(hash32(String(seed)));
    const range = SUBSTAT_ROLL_RANGE[rarity];
    const out = [];
    if (!range) return out;
    while (out.length < Math.min(substatCount(rarity), pool.length)) {
      const i = Math.floor(rng() * pool.length);
      const stat = pool.splice(i, 1)[0];
      // 0.1-point increments keep display and combat deterministic across reloads.
      const steps = Math.round((range[1] - range[0]) * 10);
      const value = Math.round((range[0] + Math.floor(rng() * (steps + 1)) / 10) * 10 * (SUBSTAT_SCALE[stat] || 1)) / 10;
      out.push({ stat, value });
    }
    return out;
  }
  function setSupport(mode) {
    const result = {};
    Object.keys(SETS).forEach(id => {
      const s = SETS[id], flags = s.support[mode] || [false, false];
      result[id] = {
        two: { active: !!flags[0], effect: s.two },
        four: { active: !!flags[1], effect: s.four }
      };
    });
    return result;
  }
  function activeSetEffects(setId, pieceCount, mode) {
    const set = SETS[setId];
    if (!set) return [];
    const support = set.support[mode] || [false, false];
    const out = [];
    if (pieceCount >= 2) out.push({ threshold: 2, effect: set.two, active: !!support[0] });
    if (pieceCount >= 4) out.push({ threshold: 4, effect: set.four, active: !!support[1] });
    return out;
  }

  /* Resolve equipped set counts for a character. This is runtime-only battle data;
   * it is never written back into the save. Unsupported stats stay inactive rather
   * than being aliased to a superficially similar mechanic. */
  function combatSetBonuses(save, characterId, mode) {
    // Use the same ownership/slot/UID validation as inventory and set previews.
    // A stale or malformed equipped reference must never grant a combat bonus.
    const gear = save && save.gear;
    const counts = countEquippedSets(gear, characterId);
    const active = {};
    Object.keys(SETS).forEach(id => {
      const flags = (SETS[id].support[mode] || [false, false]);
      const n = counts[id] || 0;
      active[id + '2'] = n >= 2 && !!flags[0];
      active[id + '4'] = n >= 4 && !!flags[1];
    });
    return { counts: Object.assign({}, counts), active };
  }

  /* V2 combat bridge for migrated legacy gear.
   * Legacy main stats are stored as percentage points (e.g. atk: 3 = +3%).
   * Substat values are intentionally ignored until their balance ranges are approved.
   * This replaces, rather than stacks with, the legacy owned[].eq bonus path.
   */
  function bonusForCharacter(save, characterId) {
    // Keep the legacy combat bridge on the same strict UID/slot/value validation
    // as the V2 stat preview; malformed or stale references grant no stats.
    return statBonus(save && save.gear, characterId);
  }
  function rollEquipmentRarity(rng) {
    const r = (rng || Math.random)();
    if (r < DROP_RATES.UR) return 'UR';
    if (r < DROP_RATES.UR + DROP_RATES.SR) return 'SR';
    if (r < DROP_RATES.UR + DROP_RATES.SR + DROP_RATES.R) return 'R';
    return null;
  }

  /* Refund is a one-time reconstruction from the old enhancement formula:
   * each level costs baseGold * level (cumulative base * L(L+1)/2).
   * eqLv is keyed by item ID, so refund once per ID, never once per instance.
   * Callers must pass the actual historical ENH constants and audited item definitions.
   */
  function calculateEnhancementRefund(eqLv, legacyItems, enh) {
    const goldByRarity = enh && enh.gold || {};
    const max = Math.max(0, Number(enh && enh.max) || 0);
    const result = { gold: 0, entries: [], warnings: [] };   // gold only: duplicate items are NOT refunded (decision 2026-12-19)
    Object.keys(eqLv || {}).sort().forEach(id => {
      const level = Math.max(0, Math.min(max, Number(eqLv[id]) | 0));
      if (!level) return;
      const def = legacyItems && legacyItems[id];
      if (!def || !Object.prototype.hasOwnProperty.call(goldByRarity, def.rar)) {
        result.warnings.push('missing-refund-definition:' + id);
        return;
      }
      const gold = Number(goldByRarity[def.rar]) * level * (level + 1) / 2;
      result.gold += gold;
      result.entries.push({ legacyId: id, rarity: def.rar, level, gold });
    });
    return result;
  }

  /* Pure migration preview: returns a cloned save; never writes storage.
   * Existing equipped copies are assigned first in stable character/slot order.
   * Any over-equipped references beyond the old inventory count are unequipped, not duplicated.
   * Unworn runes are assigned in sorted item-ID order, alternating earrings then relic.
   */
  function migratePreview(oldSave, legacyItems, enh) {
    if (!oldSave || typeof oldSave !== 'object' || !oldSave.owned) throw new Error('invalid-save');
    const next = clone(oldSave);
    if (next.eqv >= VERSION || (next.gear && next.gear.version >= VERSION)) {
      return { save: next, alreadyMigrated: true, report: { created: 0, equipped: 0, warnings: [] } };
    }
    const defs = legacyItems || {};
    const inv = oldSave.inv && typeof oldSave.inv === 'object' ? oldSave.inv : {};
    const warnings = [], released = [];
    const allocations = Object.create(null);
    const equippedByCharacter = Object.create(null);
    let created = 0, equipped = 0;

    Object.keys(inv).sort().forEach(id => {
      const def = defs[id], count = Math.max(0, Math.min(999, Number(inv[id]) | 0));
      if (!count) return;
      if (!def) { warnings.push('missing-legacy-definition:' + id); return; }
      const validRarity = RARITY[def.rar] ? def.rar : 'R';
      if (def.rar === 'SSR') warnings.push('legacy-SSR-preserved:' + id);
      const slot = LEGACY_TYPE_MAP[def.slot] || (def.slot === 'rune' ? null : null);
      if (def.slot !== 'rune' && !slot) { warnings.push('unmapped-legacy-slot:' + id); return; }
      allocations[id] = { def, count, validRarity, slot, assigned: [] };
    });

    // Allocate equipped references first; r1/r2 have explicit target slots.
    Object.keys(oldSave.owned).sort().forEach(charId => {
      const oldEq = oldSave.owned[charId] && oldSave.owned[charId].eq || {};
      const mapped = {};
      OLD_SLOT_ORDER.forEach(oldSlot => {
        const oldId = oldEq[oldSlot], rec = allocations[oldId];
        if (!oldId) return;
        if (!rec) { warnings.push('missing-equipped-item:' + charId + ':' + oldSlot + ':' + oldId); released.push({ char: charId, slot: oldSlot, item: oldId, reason: 'missing-item' }); return; }
        const targetSlot = LEGACY_SLOT_MAP[oldSlot];
        if (oldSlot === 'r1' || oldSlot === 'r2') {
          if (rec.def.slot !== 'rune') { warnings.push('equipped-slot-type-mismatch:' + charId + ':' + oldSlot); released.push({ char: charId, slot: oldSlot, item: oldId, reason: 'slot-type-mismatch' }); return; }
        } else if (rec.slot !== targetSlot) {
          warnings.push('equipped-slot-type-mismatch:' + charId + ':' + oldSlot); released.push({ char: charId, slot: oldSlot, item: oldId, reason: 'slot-type-mismatch' }); return;
        }
        if (rec.assigned.length >= rec.count) {
          warnings.push('over-equipped-unequipped:' + charId + ':' + oldSlot + ':' + oldId); released.push({ char: charId, slot: oldSlot, item: oldId, reason: 'over-equipped' }); return;
        }
        const ordinal = rec.assigned.length + 1;
        const uid = 'legacy_' + oldId + '_' + String(ordinal).padStart(3, '0');
        rec.assigned.push({ uid, slot: targetSlot, equippedBy: charId });
        mapped[targetSlot] = uid;
        equipped++;
      });
      if (Object.keys(mapped).length) equippedByCharacter[charId] = mapped;
    });

    // Allocate all remaining inventory copies; unassigned runes alternate earrings/relic.
    let runeTurn = 0;
    Object.keys(allocations).sort().forEach(id => {
      const rec = allocations[id];
      while (rec.assigned.length < rec.count) {
        const ordinal = rec.assigned.length + 1;
        const uid = 'legacy_' + id + '_' + String(ordinal).padStart(3, '0');
        let slot = rec.slot;
        if (rec.def.slot === 'rune') { slot = runeTurn % 2 === 0 ? 'earrings' : 'relic'; runeTurn++; }
        rec.assigned.push({ uid, slot, equippedBy: null });
      }
    });

    const gear = { version: VERSION, items: {}, equipped: {}, migration: {} };
    Object.keys(allocations).sort().forEach(id => {
      const rec = allocations[id];
      rec.assigned.forEach((a, index) => {
        const seed = id + ':' + (index + 1);
        gear.items[a.uid] = {
          id: a.uid, legacyId: id, name: rec.def.name || id, slot: a.slot,
          rarity: rec.validRarity, setId: null,
          // Preserve the old base stat only; never migrate the enhanced statOf() result.
          mainStat: clone(rec.def.stat || {}), subStats: rollSubstats(rec.validRarity, seed),
          locked: false, legacyEnhancementLevel: Math.max(0, Math.min(5, Number(oldSave.eqLv && oldSave.eqLv[id]) | 0)),
          createdAt: 0, source: 'legacy-migration'
        };
        created++;
      });
    });
    gear.equipped = equippedByCharacter;   // lives in S.gear (cleanSave rebuilds owned[], so nothing V2 may live there)
    if (Object.keys(gear.items).length > MAX_ITEMS) warnings.push('inventory-exceeds-cap:' + Object.keys(gear.items).length + '/' + MAX_ITEMS + '; salvage legacy gear before committing');

    const refund = calculateEnhancementRefund(oldSave.eqLv || {}, defs, enh || { max: 5, gold: { R: 2000, SR: 5000, UR: 12000 } });
    gear.migration = {
      version: VERSION, completed: true,
      legacySlotMap: clone(LEGACY_SLOT_MAP),
      runeInventoryRule: 'sorted-id-alternating-earrings-relic',
      overEquipRule: 'keep-stable-first-references-within-owned-count; unequip-excess',
      refund: { gold: refund.gold, entries: refund.entries, warnings: refund.warnings, claimed: true },
      released,
      backup: { goldBefore: Number(oldSave.gold) || 0, inv: clone(oldSave.inv || {}), eqLv: clone(oldSave.eqLv || {}), equipped: clone(Object.fromEntries(Object.keys(oldSave.owned).map(id => [id, oldSave.owned[id].eq || {}]))) }
    };
    next.gear = gear;
    next.eqv = VERSION;
    return {
      save: next, alreadyMigrated: false,
      report: { created, equipped, warnings, released, refund }
    };
  }

  /* Atomic in-place commit onto the live save object `s`.
   * Everything (gear, eqv flag, gold refund, legacy eq release, eqLv clear) is built on a clone first and only
   * copied onto `s` at the very end, so a throw leaves `s` completely untouched. The caller saves once afterwards:
   * refund + eqv=2 therefore always land in the same save. Old inv / eq / eqLv are kept in gear.migration.backup. */
  function commit(s, legacyItems, enh) {
    if (!s || typeof s !== 'object' || !s.owned) return { ok: false, err: 'invalid-save' };
    const hasEqv = Number(s.eqv) >= VERSION;
    const hasGear = !!(s.gear && Number(s.gear.version) >= VERSION);
    if (hasEqv && hasGear) return { ok: true, already: true };
    // A single migration marker means the save is inconsistent. Never retry and risk a second refund.
    if (hasEqv !== hasGear) return { ok: false, err: 'inconsistent-migration-markers' };
    let r;
    try { r = migratePreview(s, legacyItems, enh); } catch (e) { return { ok: false, err: 'migrate-failed:' + (e && e.message) }; }
    if (r.alreadyMigrated) return { ok: false, err: 'unexpected-already-migrated' };
    if (r.report.warnings.some(w => String(w).startsWith('inventory-exceeds-cap:'))) return { ok: false, err: 'inventory-exceeds-cap', warnings: r.report.warnings.slice() };
    const n = r.save, gold = Number(r.report.refund.gold) || 0;
    // Missing balances retain the legacy zero default; malformed non-empty values fail closed.
    const currentGold = s.gold == null ? 0 : Number(s.gold);
    if (!Number.isFinite(currentGold) || currentGold < 0 || currentGold > 1e9) {
      return { ok: false, err: 'invalid-gold-balance' };
    }
    // Lifetime payout never exceeds the computed refund: gold already paid and not yet clawed back by a rollback is deducted.
    const paidBefore = Math.max(0, Number(s.eqRefundPaid) || 0), payout = Math.max(0, gold - paidBefore);
    // Never record a full refund when the gold cap would silently truncate it.
    // Reject the whole migration so the user can spend gold or receive a separately
    // reviewed overflow policy before trying again.
    if (!Number.isSafeInteger(gold) || gold < 0 || payout > 1e9 - currentGold) {
      return { ok: false, err: 'refund-exceeds-gold-cap', required: payout, available: 1e9 - currentGold };
    }
    const newGold = currentGold + payout;
    // legacy per-character eq: drop only the released references; everything else stays valid for the old UI
    r.report.released.forEach(x => { const o = n.owned[x.char]; if (o && o.eq) { delete o.eq[x.slot]; if (!Object.keys(o.eq).length) delete o.eq; } });
    // --- point of no return: plain assignments, no throwing code below ---
    for (const id of Object.keys(n.owned)) s.owned[id] = n.owned[id];
    s.gear = n.gear; s.eqv = VERSION; s.gold = newGold; s.eqLv = {};
    s.eqRefund = { gold, paid: payout, entries: r.report.refund.entries, claimed: true };
    s.eqRefundPaid = paidBefore + payout;
    return { ok: true, report: r.report };
  }

  /* Emergency rollback to the pre-migration (legacy) save shape.
   * - restores legacy inv / eqLv / per-character eq from gear.migration.backup
   * - claws back the refund gold that was actually paid (never more than the current balance; any shortfall stays
   *   recorded in s.eqRefundPaid, so a later re-migration pays only the difference: lifetime refund <= computed refund)
   * - gear obtained AFTER the migration (drops, grants) would be lost, so it is refused unless opts.force is set
   * Built on a clone and applied with plain assignments at the end: a failure leaves `s` untouched. */
  function rollback(s, opts) {
    opts = opts || {};
    if (!s || typeof s !== 'object' || !s.owned) return { ok: false, err: 'invalid-save' };
    const gear = s.gear, bk = gear && gear.migration && gear.migration.backup;
    if (!(Number(s.eqv) >= VERSION) || !gear || !bk || typeof bk !== 'object') return { ok: false, err: 'no-backup' };
    if (!bk.inv || typeof bk.inv !== 'object' || !bk.eqLv || typeof bk.eqLv !== 'object' || !bk.equipped || typeof bk.equipped !== 'object') return { ok: false, err: 'backup-corrupt' };
    const currentGold = s.gold == null ? 0 : Number(s.gold);
    if (!Number.isFinite(currentGold) || currentGold < 0 || currentGold > 1e9) return { ok: false, err: 'invalid-gold-balance' };
    const items = (gear && gear.items) || {};
    const newItems = Object.keys(items).filter(id => !items[id] || items[id].source !== 'legacy-migration').length;
    if (newItems > 0 && !opts.force) return { ok: false, err: 'would-lose-new-items', count: newItems };
    const paid = Math.max(0, Number(s.eqRefundPaid) || 0), claw = Math.min(currentGold, paid);
    const owned = {};
    Object.keys(s.owned).forEach(id => {
      const o = clone(s.owned[id]), eq = bk.equipped[id];
      if (eq && typeof eq === 'object' && Object.keys(eq).length) o.eq = clone(eq); else delete o.eq;
      owned[id] = o;
    });
    // --- plain assignments below ---
    for (const id of Object.keys(owned)) s.owned[id] = owned[id];
    s.inv = clone(bk.inv); s.eqLv = clone(bk.eqLv);
    s.gold = currentGold - claw; s.eqRefundPaid = paid - claw;
    delete s.gear; delete s.eqv; delete s.eqRefund;
    return { ok: true, clawedBack: claw, unrecoveredRefund: paid - claw, lostNewItems: newItems };
  }


  const SLOT_IDS = new Set(SLOTS.map(x => x.id));
  function v2Ready(save) {
    return !!(save && Number(save.eqv) >= VERSION && save.gear && Number(save.gear.version) >= VERSION &&
      save.gear.items && typeof save.gear.items === 'object' && !Array.isArray(save.gear.items) &&
      save.gear.equipped && typeof save.gear.equipped === 'object' && !Array.isArray(save.gear.equipped));
  }
  function locateUid(equipped, uid) {
    const found = [];
    Object.keys(equipped || {}).sort().forEach(charId => {
      const slots = equipped[charId] || {};
      Object.keys(slots).sort().forEach(slot => {
        if (slots[slot] === uid) found.push({ characterId: charId, slot });
      });
    });
    return found;
  }
  function validateOwnership(save) {
    const errors = [], refs = Object.create(null);
    if (!v2Ready(save)) return { ok: false, errors: ['v2-save-not-ready'] };
    if (!save.owned || typeof save.owned !== 'object' || Array.isArray(save.owned)) {
      return { ok: false, errors: ['invalid-owned-map'] };
    }

    Object.keys(save.gear.equipped).sort().forEach(charId => {
      const slots = save.gear.equipped[charId];
      if (!slots || typeof slots !== 'object' || Array.isArray(slots)) {
        errors.push('invalid-equipped-slot-map:' + charId);
        return;
      }
      if (!Object.prototype.hasOwnProperty.call(save.owned, charId)) {
        errors.push('unknown-character:' + charId);
      }
      Object.keys(slots).sort().forEach(slot => {
        const uid = slots[slot];
        if (typeof uid !== 'string' || !uid.trim()) {
          errors.push('invalid-equipped-uid:' + charId + ':' + slot);
          return;
        }
        if (!SLOT_IDS.has(slot)) errors.push('invalid-equipped-slot:' + charId + ':' + slot);
        if (!Object.prototype.hasOwnProperty.call(save.gear.items, uid)) {
          errors.push('missing-equipped-item:' + charId + ':' + slot + ':' + uid);
          return;
        }
        const item = save.gear.items[uid];
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
          errors.push('invalid-equipped-item-record:' + charId + ':' + slot + ':' + uid);
          return;
        }
        if (item.id !== uid) errors.push('equipped-item-id-mismatch:' + charId + ':' + slot + ':' + uid);
        if (item.slot !== slot) errors.push('equipped-slot-mismatch:' + charId + ':' + slot + ':' + uid);
        (refs[uid] = refs[uid] || []).push(charId + ':' + slot);
      });
    });
    Object.keys(refs).forEach(uid => {
      if (refs[uid].length > 1) errors.push('duplicate-equipped-reference:' + uid);
    });
    return { ok: errors.length === 0, errors };
  }
  function equip(save, characterId, uid) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    if (!save.owned || !Object.prototype.hasOwnProperty.call(save.owned, characterId)) return { ok: false, err: 'character-not-owned' };
    const item = save.gear.items[uid];
    if (!item) return { ok: false, err: 'item-not-owned' };
    if (typeof uid !== 'string' || !uid.trim() || !item || typeof item !== 'object' || Array.isArray(item) || item.id !== uid) {
      return { ok: false, err: 'item-identity-mismatch' };
    }
    if (!SLOT_IDS.has(item.slot)) return { ok: false, err: 'invalid-item-slot' };
    if (item.locked === true) return { ok: false, err: 'locked' };
    const audit = validateOwnership(save);
    if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    const slot = item.slot, currentUid = (save.gear.equipped[characterId] || {})[slot];
    if (currentUid && save.gear.items[currentUid] && save.gear.items[currentUid].locked === true) return { ok: false, err: 'locked-slot' };
    const next = clone(save);
    let movedFrom = null;
    Object.keys(next.gear.equipped).forEach(cid => {
      const slots = next.gear.equipped[cid] || {};
      Object.keys(slots).forEach(s => {
        if (slots[s] === uid) { delete slots[s]; movedFrom = { characterId: cid, slot: s }; }
      });
      if (!Object.keys(slots).length) delete next.gear.equipped[cid];
    });
    next.gear.equipped[characterId] = next.gear.equipped[characterId] || {};
    const replacedUid = next.gear.equipped[characterId][slot] || null;
    next.gear.equipped[characterId][slot] = uid;
    return { ok: true, save: next, slot, uid, replacedUid, movedFrom };
  }
  function unequip(save, characterId, slot) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    if (!save.owned || !Object.prototype.hasOwnProperty.call(save.owned, characterId)) return { ok: false, err: 'character-not-owned' };
    if (!SLOT_IDS.has(slot)) return { ok: false, err: 'invalid-slot' };
    const audit = validateOwnership(save);
    if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    const current = save.gear.equipped[characterId] || {};
    const uid = current[slot];
    if (!uid) return { ok: false, err: 'slot-empty' };
    if (save.gear.items[uid] && save.gear.items[uid].locked === true) return { ok: false, err: 'locked' };
    const next = clone(save);
    delete next.gear.equipped[characterId][slot];
    if (!Object.keys(next.gear.equipped[characterId]).length) delete next.gear.equipped[characterId];
    return { ok: true, save: next, characterId, slot, uid };
  }
  function setLocked(save, uid, locked) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    if (!Object.prototype.hasOwnProperty.call(save.gear.items, uid)) return { ok: false, err: 'item-not-owned' };
    const item = save.gear.items[uid];
    if (typeof uid !== 'string' || !uid.trim() || !item || typeof item !== 'object' || Array.isArray(item) || item.id !== uid) {
      return { ok: false, err: 'item-identity-mismatch' };
    }
    if (typeof locked !== 'boolean') return { ok: false, err: 'invalid-lock-value' };
    const audit = validateOwnership(save);
    if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    const next = clone(save);
    next.gear.items[uid].locked = locked;
    return { ok: true, save: next, uid, locked };
  }

  function grantItem(save, definition, uid) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    if (!definition || typeof definition !== 'object' || Array.isArray(definition)) return { ok: false, err: 'invalid-item-definition' };
    if (typeof uid !== 'string' || !uid.trim() || uid.length > 120) return { ok: false, err: 'invalid-item-uid' };
    if (Object.prototype.hasOwnProperty.call(save.gear.items, uid)) return { ok: false, err: 'duplicate-item-uid' };
    if (Object.keys(save.gear.items).length >= MAX_ITEMS) return { ok: false, err: 'inventory-full', limit: MAX_ITEMS };
    if (!SLOT_IDS.has(definition.slot)) return { ok: false, err: 'invalid-item-slot' };
    if (!Object.prototype.hasOwnProperty.call(RARITY, definition.rarity)) return { ok: false, err: 'invalid-item-rarity' };
    if (definition.setId != null && !Object.prototype.hasOwnProperty.call(SETS, definition.setId)) return { ok: false, err: 'invalid-set-id' };
    const mainStat = definition.mainStat && typeof definition.mainStat === 'object' && !Array.isArray(definition.mainStat) ? definition.mainStat : {};
    const subStats = Array.isArray(definition.subStats) ? definition.subStats : [];
    if (subStats.length > substatCount(definition.rarity)) return { ok: false, err: 'too-many-substats' };
    const seen = new Set();
    for (const s of subStats) {
      if (!s || !SUBSTAT_POOL.includes(s.stat) || seen.has(s.stat)) return { ok: false, err: 'invalid-substat' };
      seen.add(s.stat);
      if (s.value !== null && s.value !== undefined && !Number.isFinite(Number(s.value))) return { ok: false, err: 'invalid-substat-value' };
    }
    for (const key of Object.keys(mainStat)) {
      if (!Number.isFinite(Number(mainStat[key]))) return { ok: false, err: 'invalid-main-stat' };
    }
    const next = clone(save);
    next.gear.items[uid] = {
      id: uid,
      name: String(definition.name || '未命名裝備').slice(0, 80),
      slot: definition.slot,
      rarity: definition.rarity,
      setId: definition.setId || null,
      mainStat: clone(mainStat),
      subStats: clone(subStats).map(s => ({ stat: s.stat, value: s.value == null ? null : Number(s.value) })),
      locked: false,
      createdAt: definition.createdAt == null ? Date.now() : (Number.isFinite(Number(definition.createdAt)) ? Number(definition.createdAt) : Date.now()),
      source: String(definition.source || 'unknown').slice(0, 40)
    };
    return { ok: true, save: next, uid, item: next.gear.items[uid] };
  }

  // V2 enhancement/salvage deliberately reuses the live legacy economy values:
  // +20% main-stat multiplier per level (max +5), same-rarity/slot/set/name spare copy,
  // and existing R/SR/UR salvage returns. Null substats remain null and are never fabricated.
  const ENHANCEMENT = Object.freeze({ max: 5, per: 0.2, substatPer: 0.5, gold: { R: 2000, SR: 5000, UR: 12000 } });
  const SALVAGE = Object.freeze({ R: { gold: 800, leaf: 0 }, SR: { gold: 0, leaf: 1 }, UR: { gold: 0, leaf: 3 } });

  function equippedUidSet(gear) {
    const used = new Set();
    Object.keys((gear && gear.equipped) || {}).forEach(charId => {
      Object.keys(gear.equipped[charId] || {}).forEach(slot => used.add(gear.equipped[charId][slot]));
    });
    return used;
  }
  function sameEnhancementFamily(a, b) {
    return !!a && !!b && a.id !== b.id && a.slot === b.slot && a.rarity === b.rarity &&
      (a.setId || null) === (b.setId || null) && a.name === b.name;
  }
  function enhancementCost(item) {
    const base = item && ENHANCEMENT.gold[item.rarity];
    const level = Math.max(0, Math.min(ENHANCEMENT.max, Number(item && item.enhancementLevel) || 0));
    return Number.isFinite(base) ? base * (level + 1) : null;
  }
  function enhanceItem(save, uid) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    // 規格:裝備不可強化、洗練、升級或重新隨機(副屬性取得後固定)。保留函式只為相容,一律拒絕。
    return { ok: false, err: 'enhancement-disabled' };
    // eslint-disable-next-line no-unreachable
    const item = save.gear.items[uid];
    if (!item || item.id !== uid) return { ok: false, err: 'item-not-owned' };
    if (item.locked === true) return { ok: false, err: 'locked' };
    if (!Object.prototype.hasOwnProperty.call(ENHANCEMENT.gold, item.rarity)) return { ok: false, err: 'rarity-not-enhanceable' };
    const level = Math.max(0, Math.min(ENHANCEMENT.max, Number(item.enhancementLevel) || 0));
    if (level >= ENHANCEMENT.max) return { ok: false, err: 'max' };
    const used = equippedUidSet(save.gear);
    const material = Object.keys(save.gear.items).sort().map(id => save.gear.items[id]).find(other =>
      !used.has(other.id) && other.locked !== true && sameEnhancementFamily(item, other));
    if (!material) return { ok: false, err: 'copy' };
    const cost = enhancementCost(item);
    const gold = save.gold == null ? 0 : Number(save.gold);
    if (!Number.isFinite(gold) || gold < 0) return { ok: false, err: 'invalid-gold-balance' };
    if (gold < cost) return { ok: false, err: 'gold', need: cost };
    const next = clone(save);
    next.gold = gold - cost;
    const upgraded = next.gear.items[uid];
    upgraded.enhancementLevel = level + 1;
    // Each successful enhancement adds +0.5 percentage points to every
    // numeric substat. Null/legacy placeholders remain inert and untouched.
    upgraded.subStats = (Array.isArray(upgraded.subStats) ? upgraded.subStats : []).map(sub => {
      if (!sub || sub.value === null || sub.value === undefined) return sub;
      const value = Number(sub.value);
      if (!Number.isFinite(value) || value <= 0 || value > 100) return sub;
      return Object.assign({}, sub, { value: Math.round((value + ENHANCEMENT.substatPer) * 10) / 10 });
    });
    delete next.gear.items[material.id];
    return { ok: true, save: next, uid, level: level + 1, consumedUid: material.id, gold: cost };
  }
  function salvageItem(save, uid) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    const item = save.gear.items[uid];
    if (!item || item.id !== uid) return { ok: false, err: 'item-not-owned' };
    if (item.locked === true) return { ok: false, err: 'locked' };
    if (equippedUidSet(save.gear).has(uid)) return { ok: false, err: 'equipped' };
    const reward = SALVAGE[item.rarity];
    if (!reward) return { ok: false, err: 'rarity-not-salvageable' };
    const gold = save.gold == null ? 0 : Number(save.gold);
    const leaf = save.leaf == null ? 0 : Number(save.leaf);
    if (!Number.isFinite(gold) || gold < 0 || !Number.isFinite(leaf) || leaf < 0) return { ok: false, err: 'invalid-resource-balance' };
    const next = clone(save);
    delete next.gear.items[uid];
    next.gold = gold + reward.gold;
    next.leaf = leaf + reward.leaf;
    return { ok: true, save: next, uid, gold: reward.gold, leaf: reward.leaf };
  }


  function salvageMany(save, filter) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    const f = filter && typeof filter === 'object' ? filter : {};
    const rarity = f.rarity || null;
    if (rarity && !Object.prototype.hasOwnProperty.call(SALVAGE, rarity)) return { ok: false, err: 'rarity-not-salvageable' };
    const audit = validateOwnership(save);
    if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    const used = equippedUidSet(save.gear);
    const candidates = Object.keys(save.gear.items).sort().filter(uid => {
      const item = save.gear.items[uid];
      return item && (!rarity || item.rarity === rarity) && item.locked !== true &&
        !used.has(uid) && !!SALVAGE[item.rarity];
    });
    const limit = Math.max(0, Math.min(MAX_ITEMS, Number.isInteger(f.limit) ? f.limit : candidates.length));
    const removed = candidates.slice(0, limit);
    const goldBalance = save.gold == null ? 0 : Number(save.gold);
    const leafBalance = save.leaf == null ? 0 : Number(save.leaf);
    if (!Number.isFinite(goldBalance) || goldBalance < 0 || !Number.isFinite(leafBalance) || leafBalance < 0) {
      return { ok: false, err: 'invalid-resource-balance' };
    }
    let gold = 0, leaf = 0;
    removed.forEach(uid => { const reward = SALVAGE[save.gear.items[uid].rarity]; gold += reward.gold || 0; leaf += reward.leaf || 0; });
    const next = clone(save);
    removed.forEach(uid => { delete next.gear.items[uid]; });
    next.gold = goldBalance + gold;
    next.leaf = leafBalance + leaf;
    return { ok: true, save: next, removed, count: removed.length, gold, leaf,
      skipped: Object.keys(save.gear.items).length - removed.length };
  }

  function inventoryStatus(save) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    const count = Object.keys(save.gear.items).length;
    return { ok: true, count, limit: MAX_ITEMS, remaining: Math.max(0, MAX_ITEMS - count),
      nearLimit: count >= SALVAGE_WARNING_AT, full: count >= MAX_ITEMS };
  }

  function trimInventory(save, limit) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    limit = limit == null ? MAX_ITEMS : Math.max(0, Math.floor(Number(limit)));
    if (!Number.isFinite(limit)) return { ok: false, err: 'invalid-limit' };
    const ids = Object.keys(save.gear.items);
    if (ids.length <= limit) return { ok: true, save: clone(save), removed: [], count: ids.length };
    const audit = validateOwnership(save);
    if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    const equipped = equippedUidSet(save.gear);
    const locked = ids.filter(uid => save.gear.items[uid] && save.gear.items[uid].locked === true);
    const protectedCount = ids.filter(uid => equipped.has(uid) || (save.gear.items[uid] && save.gear.items[uid].locked === true)).length;
    if (protectedCount > limit) return { ok: false, err: 'protected-items-exceed-limit', protectedCount, limit };
    const priority = uid => {
      const item = save.gear.items[uid] || {};
      return [equipped.has(uid) ? 1 : 0, item.locked === true ? 1 : 0, RARITY[item.rarity] || 0,
        Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : 0, String(uid)];
    };
    ids.sort((a,b) => {
      const A=priority(a), B=priority(b);
      for (let i=0;i<A.length;i++) {
        if (A[i] === B[i]) continue;
        if (i < 4) return B[i] - A[i];
        return String(B[i]).localeCompare(String(A[i]));
      }
      return 0;
    });
    const keep = new Set(ids.slice(0, limit)), next = clone(save), removed = [];
    Object.keys(next.gear.items).forEach(uid => { if (!keep.has(uid)) { delete next.gear.items[uid]; removed.push(uid); } });
    return { ok: true, save: next, removed, count: limit, protectedCount, lockedCount: locked.length };
  }

  const PREF_WEIGHTS = Object.freeze({
    output: { reactDmg:0.7, hp:0.1, atk:1, def:0.1, critRate:0.9, critDamage:0.8, speed:0.55, effectHit:0.25, effectResist:0.05, energyRegen:0.35, healingBonus:0.05 },
    survival: { reactDmg:0.05, hp:0.9, atk:0.1, def:0.85, critRate:0.05, critDamage:0.05, speed:0.45, effectHit:0.05, effectResist:0.75, energyRegen:0.2, healingBonus:0.2 },
    support: { reactDmg:0.3, hp:0.45, atk:0.2, def:0.35, critRate:0.05, critDamage:0.05, speed:0.9, effectHit:0.75, effectResist:0.45, energyRegen:0.85, healingBonus:0.85 }
  });
  const ROLE_WEIGHTS = Object.freeze({
    '主C': { reactDmg:0.75, hp:0.25, atk:1, def:0.2, critRate:0.95, critDamage:0.85, speed:0.5, effectHit:0.15, effectResist:0.05, energyRegen:0.45, healingBonus:0.0 },
    '副C': { reactDmg:0.7, hp:0.35, atk:0.9, def:0.3, critRate:0.8, critDamage:0.7, speed:0.55, effectHit:0.3, effectResist:0.15, energyRegen:0.55, healingBonus:0.1 },
    '輔助': { reactDmg:0.2, hp:0.65, atk:0.25, def:0.55, critRate:0.05, critDamage:0.05, speed:0.85, effectHit:0.55, effectResist:0.55, energyRegen:0.8, healingBonus:0.9 },
    '特殊': { reactDmg:0.5, hp:0.5, atk:0.55, def:0.4, critRate:0.35, critDamage:0.3, speed:0.7, effectHit:0.75, effectResist:0.5, energyRegen:0.65, healingBonus:0.35 }
  });
  const STAT_SCORE_MAP = Object.freeze({ hp:'hp', hpPct:'hp', atk:'atk', atkPct:'atk', def:'def', defPct:'def',
    critRate:'critRate', critDamage:'critDamage', speed:'speed', effectHit:'effectHit',
    effectResist:'effectResist', energyRegen:'energyRegen', healingBonus:'healingBonus', reactDmg:'reactDmg' });
  function scoreItem(item, role, preference) {
    if (!item) return 0;
    const pref = PREF_WEIGHTS[preference] || PREF_WEIGHTS.output;
    const roleW = ROLE_WEIGHTS[role] || ROLE_WEIGHTS['特殊'];
    const weights = {};
    Object.keys(pref).forEach(k => { weights[k] = pref[k] * 0.55 + roleW[k] * 0.45; });
    const total = {};
    const level = Math.max(0, Math.min(ENHANCEMENT.max, Number(item.enhancementLevel) || 0));
    const mainMultiplier = 1 + ENHANCEMENT.per * level;
    Object.keys(item.mainStat || {}).forEach(k => {
      const stat = STAT_SCORE_MAP[k], value = Number(item.mainStat[k]) * mainMultiplier;
      if (stat && Number.isFinite(value) && value > 0) total[stat] = (total[stat] || 0) + value;
    });
    (Array.isArray(item.subStats) ? item.subStats : []).forEach(sub => {
      const stat = sub && STAT_SCORE_MAP[sub.stat], value = sub && sub.value != null ? Number(sub.value) : NaN;
      if (stat && Number.isFinite(value) && value > 0 && value <= 100) total[stat] = (total[stat] || 0) + value;
    });
    return Object.keys(total).reduce((sum,k) => sum + total[k] * (weights[k] || 0), 0);
  }

  function maxAssignment(scores) {
    const n = scores.length, m = n ? scores[0].length : 0;
    if (!n) return [];
    const u = Array(n+1).fill(0), v = Array(m+1).fill(0), p = Array(m+1).fill(0), way = Array(m+1).fill(0);
    for (let i=1;i<=n;i++) {
      p[0]=i; let j0=0;
      const minv=Array(m+1).fill(Infinity), used=Array(m+1).fill(false);
      do {
        used[j0]=true;
        const i0=p[j0]; let delta=Infinity, j1=0;
        for(let j=1;j<=m;j++) if(!used[j]) {
          const cur=-scores[i0-1][j-1]-u[i0]-v[j];
          if(cur<minv[j]) { minv[j]=cur; way[j]=j0; }
          if(minv[j]<delta) { delta=minv[j]; j1=j; }
        }
        for(let j=0;j<=m;j++) { if(used[j]) { u[p[j]]+=delta; v[j]-=delta; } else minv[j]-=delta; }
        j0=j1;
      } while(p[j0]!==0);
      do { const j1=way[j0]; p[j0]=p[j1]; j0=j1; } while(j0!==0);
    }
    const assignment=Array(n).fill(-1);
    for(let j=1;j<=m;j++) if(p[j]) assignment[p[j]-1]=j-1;
    return assignment;
  }

  /* ---------- 智慧配裝 2(2026-12-24):看模式、角色、元素,而且把套裝效果算進去 ----------
   * 數字的單位是「一個人穿,整隊戰績大約提升幾 %」,用模擬量出來的(每格 700~2400 場,有穿 / 沒穿同一顆亂數種子比較)。
   * 輸出(主C、副C)和其他定位分開量。改了套裝數值要重新量。 */
  const FIT_KEYS = ['atk', 'hp', 'def', 'critRate', 'critDamage', 'speed', 'effectHit', 'effectResist', 'energyRegen', 'healingBonus', 'reactDmg'];
  const FIT_STATS = {   // 每 16.5% 屬性(反應傷害每 66%)值多少
    auto:   { dps: [1.6, 1.0, 1.0, 0.9, 0.4, 0.9, 0.5, 0.2, 0.5, 0, 0.5], sup: [1.6, 1.4, 0.9, 0.1, 0.05, 0.6, 0.5, 0.4, 0.6, 0.5, 0.2] },
    puzzle: { dps: [1.6, 2.0, 1.0, 0.7, 0.4, 2.0, 0.9, 1.1, 1.8, 0.2, 0.3], sup: [1.3, 2.8, 1.7, 0.2, 0.1, 2.2, 0.6, 1.4, 2.2, 1.1, 0.3] },
    chain:  { dps: [1.8, 1.5, 1.0, 0.8, 0.8, 0.9, 1.4, 0.9, 0.6, 0.2, 0.6], sup: [1.4, 1.5, 1.0, 0.3, 0.4, 1.4, 1.0, 1.0, 1.4, 0.6, 0.3] },
    tap:    { dps: [1.4, 1.6, 0.6, 0.8, 0.9, 3.0, 0.8, 0.9, 3.0, 0.1, 0.5], sup: [0.8, 1.9, 1.2, 0.3, 0.2, 2.2, 0.4, 1.0, 2.0, 0.3, 0.5] }
  };
  const FIT_SETS = {   // [輸出 2 件, 輸出 4 件, 其他 2 件, 其他 4 件](4 件是總共,已含 2 件)
    auto:   { moonflower: [0.6, 2.4, 0.4, 1.4], ember: [1, 2.2, 0.8, 1.8], starmetal: [1, 1.6, 1, 2], rose: [0.5, 1.1, 0.7, 1.5], butterfly: [0.5, 1.9, 0.6, 2], whiteTea: [0.2, 0.7, 1.1, 2.6], el: [1.7, 2.4, 0.9, 1.5], stShield: [0.4, 1.6, 1.5, 2.6], stSummon: [0.8, 2.4, 0.8, 2.2], stChase: [0.6, 2.6, 0.6, 1.2] },
    puzzle: { moonflower: [0.8, 1.3, 0.8, 1.1], ember: [0.8, 1.6, 0.5, 1], starmetal: [2.1, 3.4, 4, 4.8], rose: [0.6, 1.6, 0.7, 2.4], butterfly: [1.6, 2.2, 1.1, 1.4], whiteTea: [0.3, 1.6, 0.8, 2.7], el: [2.1, 2.6, 1.5, 1.9], stShield: [0.3, 1.2, 0.4, 1.6], stSummon: [0.5, 2.4, 0.5, 2], stChase: [0.3, 2, 0.3, 1.6],
      pzCombo: [0.5, 0.9, 0.3, 0.6], pzTime: [1, 2.2, 1, 2.2], pzHeart: [0.4, 0.8, 0.7, 0.9], pzColor: [1.6, 1.8, 0.9, 1], pzShield: [0.2, 1.9, 0.1, 0.9], pzBoss: [0.3, 1.6, 0.2, 0.9] },
    chain:  { moonflower: [0.6, 1.9, 0.6, 1], ember: [0.8, 1.6, 0.5, 0.9], starmetal: [1.3, 2.4, 1.5, 2.8], rose: [0.4, 0.8, 0.7, 0.9], butterfly: [2.6, 3, 1.4, 1.6], whiteTea: [0.2, 1.4, 0.3, 3.2], el: [3.2, 4.5, 2, 2.6], stShield: [0.3, 2.4, 0.4, 2.4], stSummon: [0.8, 3, 0.8, 2.2], stChase: [0.6, 3, 0.6, 2.6],
      chTime: [1, 2.6, 1, 2.6], chLong: [1.6, 3.3, 1.3, 1.8], chRhythm: [1, 1.8, 0.5, 1.4], chHeart: [0.3, 1.2, 0.4, 1.4], chFirst: [0.1, 0.5, 0.2, 0.7], chBoss: [1.4, 3.3, 0.6, 1.7] },
    tap:    { moonflower: [0.8, 1.8, 0.5, 0.9], ember: [0.9, 1.6, 0.5, 0.9], starmetal: [1.8, 4.6, 1.5, 3.8], rose: [0.4, 0.8, 0.7, 1.3], butterfly: [1.5, 2.2, 1.1, 1.4], whiteTea: [0.1, 1.8, 0.2, 2], el: [1.8, 3, 0.8, 1.8], stShield: [0.2, 1.8, 0.3, 1.7], stSummon: [0.5, 1.8, 0.5, 1], stChase: [0.2, 2.6, 0.2, 2.4],
      tpBig: [0.6, 2.6, 0.2, 1.2], tpFever: [0.5, 2.7, 0.4, 2.4], tpCombo: [0.8, 1.4, 0.2, 1], tpHeart: [0.1, 1.4, 0.1, 1.2], tpRage: [0.1, 0.4, 0.1, 0.2], tpBoss: [0.8, 3, 0.7, 1.2] }
  };
  /* 整隊共用、第二個人穿不會再疊的 4 件效果(數值 = 第二個人還剩幾成價值) */
  const FIT_ONCE = { pzTime: 0, chTime: 0, tpBig: 0.1, tpFever: 0.3, pzHeart: 0.5, chHeart: 0.3, tpHeart: 0.3, chFirst: 0 };
  const FIT_PREF = { output: ['atk', 'critRate', 'critDamage', 'reactDmg'], survival: ['hp', 'def', 'effectResist'], support: ['speed', 'energyRegen', 'healingBonus', 'effectHit'] };
  const FIT_TANKY = new Set(['rose', 'whiteTea', 'pzHeart', 'chHeart', 'tpHeart', 'chFirst']);
  function fitStatValue(item, table, preference) {
    const add = { };
    const lv = Math.max(0, Math.min(ENHANCEMENT.max, Number(item.enhancementLevel) || 0)), mul = 1 + ENHANCEMENT.per * lv;
    Object.keys(item.mainStat || {}).forEach(k => { const st = STAT_SCORE_MAP[k], v = Number(item.mainStat[k]) * mul; if (st && v > 0) add[st] = (add[st] || 0) + v; });
    (Array.isArray(item.subStats) ? item.subStats : []).forEach(x => { const st = x && STAT_SCORE_MAP[x.stat], v = x ? Number(x.value) : NaN; if (st && v > 0 && v <= 100) add[st] = (add[st] || 0) + v; });
    let sum = 0;
    FIT_KEYS.forEach((k, i) => { if (add[k]) sum += add[k] / (k === 'reactDmg' ? 66 : 16.5) * table[i] * (FIT_PREF[preference].includes(k) ? 1.5 : 1); });
    return sum;
  }
  function fitSetValue(setId, pieces, ctx) {
    if (pieces < 2) return 0;
    const set = SETS[setId], t = FIT_SETS[ctx.mode]; if (!set || (set.mode && set.mode !== ctx.mode)) return 0;
    const row = t[set.el ? 'el' : setId]; if (!row) return 0;
    const o = ctx.dps ? 0 : 2, two = row[o], four = row[o + 1];
    let v = pieces >= 4 ? four : two;
    if (set.el) { if (set.el !== ctx.el) return pieces >= 4 ? 0.2 : 0; }
    else if (setId === 'ember') { if (!ctx.cats.has('dot')) return 0; }
    else if (setId === 'butterfly') { if (pieces >= 4 && !ctx.ctrl) v = two; }
    else if (setId === 'whiteTea') { if (!ctx.cats.has('heal') && ctx.mode === 'auto') v *= 0.2; }
    else if (setId === 'stShield') { if (!ctx.cats.has('guard')) v = pieces >= 4 ? four * 0.4 : 0; }   // 自己不給護盾:只剩 4 件(靠隊友的盾)
    else if (setId === 'stSummon') { if (pieces < 4 && !ctx.pet) return 0; }
    else if (setId === 'stChase') { if (pieces < 4 && !ctx.chase) return 0; }
    if (pieces >= 4 && ctx.once[setId] && Object.prototype.hasOwnProperty.call(FIT_ONCE, setId)) v = two * (FIT_ONCE[setId] ? 1 : 0) + (v - two) * FIT_ONCE[setId];
    return v * (ctx.preference === 'survival' && FIT_TANKY.has(setId) ? 1.6 : 1);
  }
  function fitContext(charId, mode, preference, once) {
    const c = (DC.charById && DC.charById[charId]) || { role: '特殊' }, cats = DC.skCats && c.skill ? DC.skCats(c) : new Set();
    return { mode, preference, once, cats, pet: !!(DC.Style && DC.Style.PETS.includes(charId)), chase: !!(c.passive && c.passive.chase) || charId === 'idolduo', dps: c.role === '主C' || c.role === '副C', el: DC.Elem && DC.Elem.charEl ? DC.Elem.charEl(charId) : null,
      ctrl: ['stop', 'confuse', 'silence'].some(k => cats.has(k)) };
  }
  function fitEvaluate(items, ctx) {
    const table = FIT_STATS[ctx.mode][ctx.dps ? 'dps' : 'sup'], n = {};
    let v = 0; items.forEach(it => { if (!it) return; v += fitStatValue(it, table, ctx.preference); if (it.setId && SETS[it.setId]) n[it.setId] = (n[it.setId] || 0) + 1; });
    Object.keys(n).forEach(id => { v += fitSetValue(id, n[id], ctx); });
    return { v, n };
  }
  /* 一個角色的最佳組合:先試所有「4 件」「4+2」「2+2」「2+2+2」的套裝組合,每種用動態規劃決定哪一格放哪一套 */
  function fitCharacter(pool, fixed, ctx) {
    const table = FIT_STATS[ctx.mode][ctx.dps ? 'dps' : 'sup'], S = SLOTS.map(x => x.id);
    const any = {}, bySet = {}, have = {};
    S.forEach(sl => {
      const list = fixed[sl] ? [fixed[sl]] : pool[sl];
      list.forEach(it => {
        const x = { it, v: fitStatValue(it, table, ctx.preference) + (it._cur ? 1e-6 : 0) };
        if (!any[sl] || x.v > any[sl].v) any[sl] = x;
        if (it.setId && SETS[it.setId]) { const b = bySet[it.setId] = bySet[it.setId] || {}; if (!b[sl]) have[it.setId] = (have[it.setId] || 0) + 1; if (!b[sl] || x.v > b[sl].v) b[sl] = x; }
      });
    });
    const val = (id, k) => fitSetValue(id, k, ctx);
    const ids = Object.keys(have), four = ids.filter(id => have[id] >= 4 && val(id, 4) > 0), two = ids.filter(id => have[id] >= 2 && val(id, 2) > 0).sort((a, b) => val(b, 2) - val(a, 2)).slice(0, 12);
    const plans = [[]]; four.forEach(a => { plans.push([[a, 4]]); two.forEach(b => { if (b !== a) plans.push([[a, 4], [b, 2]]); }); });
    two.forEach((a, i) => { plans.push([[a, 2]]); two.slice(i + 1).forEach((b, j) => { plans.push([[a, 2], [b, 2]]); two.slice(i + j + 2).forEach(c => plans.push([[a, 2], [b, 2], [c, 2]])); }); });
    let best = null;
    plans.forEach(plan => {
      let states = { '': { need: plan.map(p => p[1]), v: 0, pick: [] } };
      S.forEach((sl, si) => {
        const next = {}, left = S.length - si - 1;
        const put = (need, v, pick) => { if (need.reduce((a, b) => a + b, 0) > left) return; const k = need.join(','); if (!next[k] || v > next[k].v) next[k] = { need, v, pick }; };
        Object.keys(states).forEach(key => {
          const st = states[key];
          put(st.need, st.v + (any[sl] ? any[sl].v : 0), st.pick.concat(any[sl] ? any[sl].it : null));
          plan.forEach((p, i) => { const x = bySet[p[0]][sl]; if (st.need[i] > 0 && x) { const nd = st.need.slice(); nd[i]--; put(nd, st.v + x.v, st.pick.concat(x.it)); } });
        });
        states = next;
      });
      Object.keys(states).forEach(k => { const e = fitEvaluate(states[k].pick, ctx); if (!best || e.v > best.v + 1e-9) best = { v: e.v, n: e.n, pick: states[k].pick }; });
    });
    return best;
  }
  function fitTeam(save, ids, mode, preference, allowTake) {
    const next = clone(save), before = clone(save.gear), idx = equippedIndex(save.gear), team = new Set(ids), used = new Set(), items = save.gear.items;
    const isDps = id => { const c = DC.charById && DC.charById[id]; return !!c && (c.role === '主C' || c.role === '副C'); };
    const order = ids.slice().sort((a, b) => isDps(b) - isDps(a));
    const run = (list, prefer) => {
      const once = {}, u = new Set(), out = {}; let total = 0;
      list.forEach(id => {
        const cur = save.gear.equipped[id] || {}, fixed = {}, pool = {};
        SLOTS.forEach(sl => {
          const c = items[cur[sl.id]]; if (c && c.locked === true) fixed[sl.id] = c;
          pool[sl.id] = prefer ? (c ? [c] : []) : Object.keys(items).filter(uid => {
            const it = items[uid]; if (!it || it.slot !== sl.id || u.has(uid)) return false;
            const o = idx[uid] && idx[uid].charId; if (o === id) return true;
            return it.locked !== true && (!o || team.has(o) || allowTake);
          }).map(uid => Object.assign({}, items[uid], { _cur: cur[sl.id] === uid }));
        });
        const ctx = fitContext(id, mode, preference, once), r = prefer ? Object.assign(fitEvaluate(SLOTS.map(sl => items[cur[sl.id]] || null), ctx), { pick: SLOTS.map(sl => items[cur[sl.id]] || null) }) : fitCharacter(pool, fixed, ctx);
        r.pick.forEach(it => { if (it) u.add(it.id); });
        Object.keys(r.n).forEach(k => { if (r.n[k] >= 4) once[k] = true; });
        out[id] = r; total += r.v;
      });
      return { out, total };
    };
    const now = run(order, true); let plan = run(order, false);
    const alt = ids.length > 1 ? run(ids.slice().reverse(), false) : plan; if (alt.total > plan.total + 1e-9) plan = alt;   // 換個順序分配,取總分高的
    const changes = [], better = plan.total > now.total + 1e-4;
    if (better) {
      const gear = next.gear, target = {};
      ids.forEach(id => { gear.equipped[id] = gear.equipped[id] || {}; plan.out[id].pick.forEach((it, i) => { target[id + '|' + SLOTS[i].id] = it ? it.id : null; }); });
      const chosen = new Set(Object.values(target).filter(Boolean));
      Object.keys(gear.equipped).forEach(cid => Object.keys(gear.equipped[cid] || {}).forEach(sl => { if (chosen.has(gear.equipped[cid][sl]) || team.has(cid)) delete gear.equipped[cid][sl]; }));
      ids.forEach(id => SLOTS.forEach(sl => {
        const to = target[id + '|' + sl.id], from = (before.equipped[id] || {})[sl.id] || null;
        if (to) gear.equipped[id][sl.id] = to; if ((to || null) !== from) changes.push({ characterId: id, slot: sl.id, from, to: to || null });
      }));
      const audit = validateOwnership(next); if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    }
    const src = better ? plan : now, sets = {};
    ids.forEach(id => { sets[id] = Object.keys(src.out[id].n).filter(k => src.out[id].n[k] >= 2 && fitSetValue(k, src.out[id].n[k], fitContext(id, mode, preference, {})) > 0).map(k => ({ setId: k, pieces: src.out[id].n[k] >= 4 ? 4 : 2 })); });
    return { ok: true, save: next, changes, preference, mode, allowTakeFromOthers: allowTake, beforeGear: before, afterGear: clone(next.gear), scoreBefore: now.total, scoreAfter: better ? plan.total : now.total, sets };
  }

  /* ---------- 裝備合成(2026-12-24):把用不到的裝備換成指定套裝、指定部位 ----------
   * R ×5 → SR ×1、SR ×5 → UR ×1、UR ×3 → UR ×1。只吃「沒上鎖、沒人穿」的,先吃副屬性最差的;副屬性重新隨機。 */
  const FUSION = Object.freeze({ R: Object.freeze({ need: 5, to: 'SR', gold: 1000 }), SR: Object.freeze({ need: 5, to: 'UR', gold: 5000 }), UR: Object.freeze({ need: 3, to: 'UR', gold: 10000 }) });
  function fusionStock(save, rarity, keep) {
    if (!v2Ready(save)) return [];
    const worn = equippedUidSet(save.gear), k = keep || {};
    const total = it => (it.subStats || []).reduce((a, x) => a + (Number(x && x.value) || 0) / (SUBSTAT_SCALE[x.stat] || 1), 0);
    return Object.keys(save.gear.items).filter(uid => { const it = save.gear.items[uid]; return it && it.rarity === rarity && it.locked !== true && !worn.has(uid) && !(k.setId && it.setId === k.setId && it.slot === k.slot); })
      .sort((a, b) => total(save.gear.items[a]) - total(save.gear.items[b]) || (a < b ? -1 : 1));
  }
  function fuse(save, opts, rng) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    const o = opts || {}, f = Object.prototype.hasOwnProperty.call(FUSION, o.rarity) ? FUSION[o.rarity] : null;
    if (!f) return { ok: false, err: 'invalid-gear-rarity' };
    if (!SLOT_IDS.has(o.slot)) return { ok: false, err: 'invalid-item-slot' };
    if (!Object.prototype.hasOwnProperty.call(SETS, o.setId)) return { ok: false, err: 'invalid-set-id' };
    const gold = Number(save.gold); if (!Number.isFinite(gold) || gold < f.gold) return { ok: false, err: 'not-enough-gold', need: f.gold };
    const audit = validateOwnership(save); if (!audit.ok) return { ok: false, err: 'equipment-ownership-corrupt', details: audit.errors };
    const stock = fusionStock(save, o.rarity, o.rarity === f.to ? { setId: o.setId, slot: o.slot } : null);   // UR 重抽:不吃「同套同部位」的,免得吃掉想留的
    if (stock.length < f.need) return { ok: false, err: 'not-enough-items', have: stock.length, need: f.need };
    const removed = stock.slice(0, f.need), next = clone(save);
    removed.forEach(uid => { delete next.gear.items[uid]; });
    const g = grantGear(next, { rarity: f.to, setId: o.setId, slot: o.slot, source: 'fusion' }, rng);
    if (!g.ok) return g;
    g.save.gold = gold - f.gold;
    return { ok: true, save: g.save, uid: g.uid, item: g.item, removed, gold: f.gold };
  }

  function optimizeTeam(save, characterIds, options) {
    if (!v2Ready(save)) return { ok:false, err:'v2-save-not-ready' };
    const audit=validateOwnership(save);
    if(!audit.ok) return { ok:false, err:'equipment-ownership-corrupt', details:audit.errors };
    const ids=Array.from(new Set((Array.isArray(characterIds)?characterIds:[]).filter(id=>save.owned && Object.prototype.hasOwnProperty.call(save.owned,id))));
    if(!ids.length || ids.length>6) return { ok:false, err:'invalid-team-size' };
    const opts=options&&typeof options==='object'?options:{};
    const preference=PREF_WEIGHTS[opts.preference]?opts.preference:'output';
    if(opts.mode&&FIT_STATS[opts.mode]) return fitTeam(save,ids,opts.mode,preference,opts.allowTakeFromOthers!==false);
    const allowTake=opts.allowTakeFromOthers!==false;
    const teamSet=new Set(ids), currentIndex=equippedIndex(save.gear);
    const before=clone(save.gear), next=clone(save), changes=[];
    for(const slot of SLOTS) {
      const candidates=Object.keys(next.gear.items).filter(uid=>next.gear.items[uid]&&next.gear.items[uid].slot===slot.id).sort();
      if(!candidates.length) continue;
      const columns=candidates.concat(ids.map((_,i)=>'__empty_'+slot.id+'_'+i));
      const matrix=ids.map(charId=>{
        const current=(next.gear.equipped[charId]||{})[slot.id];
        const currentItem=current&&next.gear.items[current];
        const role=(DC.charById&&DC.charById[charId]&&DC.charById[charId].role)||'特殊';
        return columns.map(uid=>{
          if(uid.startsWith('__empty_')) return 0;
          const item=next.gear.items[uid], owner=currentIndex[uid]&&currentIndex[uid].charId;
          if(item.locked===true) return uid===current?1e12:-1e12;
          if(currentItem&&currentItem.locked===true) return uid===current?1e12:-1e12;
          if(owner&&!teamSet.has(owner)&&!allowTake&&owner!==charId) return -1e12;
          return scoreItem(item,role,preference)+(uid===current?0.00001:0);
        });
      });
      const assigned=maxAssignment(matrix);
      const chosen=new Set();
      ids.forEach((charId,row)=>{
        const col=assigned[row], uid=col>=0?columns[col]:null;
        if(!uid||uid.startsWith('__empty_')) {
          const current=(next.gear.equipped[charId]||{})[slot.id];
          const item=current&&next.gear.items[current];
          if(current&&!(item&&item.locked===true)) {
            const res=unequip(next,charId,slot.id);
            if(res.ok) { next.gear=res.save; changes.push({characterId:charId,slot:slot.id,from:current,to:null}); }
          }
          return;
        }
        if(chosen.has(uid)) return;
        chosen.add(uid);
        const current=(next.gear.equipped[charId]||{})[slot.id];
        if(uid!==current) {
          const res=equip(next,charId,uid);
          if(res.ok) { next.gear=res.save.gear; changes.push({characterId:charId,slot:slot.id,from:current||null,to:uid}); }
        }
      });
    }
    const result={ok:true,save:next,changes,preference,allowTakeFromOthers:allowTake,beforeGear:before,afterGear:clone(next.gear)};
    return result;
  }
  function optimizeCharacter(save, characterId, options) {
    if(!save||!save.owned||!Object.prototype.hasOwnProperty.call(save.owned,characterId)) return {ok:false,err:'character-not-owned'};
    return optimizeTeam(save,[characterId],options);
  }
  function restoreOptimization(save, beforeGear, expectedAfterGear) {
    if(!v2Ready(save)||!beforeGear||!expectedAfterGear) return {ok:false,err:'invalid-undo'};
    if(JSON.stringify(save.gear)!==JSON.stringify(expectedAfterGear)) return {ok:false,err:'save-changed-since-optimization'};
    const next=clone(save); next.gear=clone(beforeGear);
    const audit=validateOwnership(next);
    if(!audit.ok) return {ok:false,err:'equipment-ownership-corrupt',details:audit.errors};
    return {ok:true,save:next};
  }

  /* pool:可以給一組套裝 id;不給 = 六套通用套裝(模式專屬套裝只從秘境和該模式的主線首通掉) */
  function rollSetId(rng, pool) {
    const ids = Array.isArray(pool) && pool.length ? pool : CORE_SET_IDS;
    const random = typeof rng === 'function' ? Number(rng()) : Math.random();
    const value = Number.isFinite(random) ? Math.max(0, Math.min(0.999999999999, random)) : 0;
    return ids[Math.floor(value * ids.length)];
  }

  /* V2 原生掉落(2026-12-20):六個部位都會掉(含頭飾),套裝可以指定(套裝秘境)或隨機。
   * 主屬性沿用舊裝備的數值尺度(百分比點數),頭飾 / 耳飾是新部位的對應款。名稱前面加套裝名,一眼看得出是哪一套。 */
  const GEAR_TABLE = Object.freeze({
    head:     { R: { name: '蝴蝶結髮夾', stat: { def: 3 } },  SR: { name: '珍珠髮冠', stat: { hp: 4, def: 2 } },  UR: { name: '星月王冠', stat: { atk: 4, def: 4 } } },
    necklace: { R: { name: '方糖胸針', stat: { def: 4 } },    SR: { name: '兔子懷錶', stat: { atk: 3, def: 3 } }, UR: { name: '星砂沙漏', stat: { atk: 4, hp: 4 } } },
    clothing: { R: { name: '蕾絲披肩', stat: { hp: 4 } },     SR: { name: '茶會禮服', stat: { hp: 7, def: 3 } },  UR: { name: '夢境斗篷', stat: { hp: 10, def: 6 } } },
    ring:     { R: { name: '木製茶匙', stat: { atk: 3 } },    SR: { name: '銀糖叉', stat: { atk: 5 } },           UR: { name: '月光權杖', stat: { atk: 8 } } },
    earrings: { R: { name: '玫瑰耳墜', stat: { atk: 2 } },    SR: { name: '星海耳墜', stat: { atk: 2, hp: 3 } },  UR: { name: '月蝕耳墜', stat: { atk: 4, hp: 4, def: 2 } } },
    relic:    { R: { name: '玫瑰符文', stat: { atk: 2 } },    SR: { name: '星海符文', stat: { atk: 2, hp: 3 } },  UR: { name: '月蝕符文', stat: { atk: 4, hp: 4, def: 2 } } }
  });
  /* 名字跟著「套裝 × 部位」的美術走(2026-12-20:原本用舊裝備名,跟圖對不上)。
   * 有套裝:套裝專屬名稱;模式專屬套裝(還沒有美術):套裝名・部位;沒有套裝:部位 × 稀有度的基本款名。 */
  const SET_PIECE_NAMES = {   // 2026-12-20:模式專屬 18 套也有美術了(assets/equipment/source/mode-*-sheet.png)
    elFire:     { head: '玫焰禮帽', necklace: '紅玉墜鍊', clothing: '熾焰禮服', ring: '焰心戒指', earrings: '赤晶耳墜', relic: '紅茶壺組' },
    elWater:    { head: '青花禮帽', necklace: '藍淚項鍊', clothing: '青花長袍', ring: '瓷花戒指', earrings: '青瓷耳墜', relic: '珍珠貝殼' },
    elThunder:  { head: '新月銀冠', necklace: '月星項鍊', clothing: '雷紋披風', ring: '雷光戒指', earrings: '銀鈴耳飾', relic: '雷鳴星儀' },
    elWind:     { head: '羽翼禮帽', necklace: '旋風項鍊', clothing: '風羽披風', ring: '羽飾戒指', earrings: '白羽耳墜', relic: '夢風羽扇' },
    elIce:      { head: '冰晶頭冠', necklace: '雪花項鍊', clothing: '霜絨斗篷', ring: '雪花戒指', earrings: '雪晶耳墜', relic: '冰糖水晶' },
    elGrass:    { head: '玫瑰花冠', necklace: '花露香瓶', clothing: '花瓣禮裙', ring: '玫瑰戒指', earrings: '櫻花耳墜', relic: '花語香囊' },
    moonflower: { head: '新月冠冕', necklace: '月痕項鍊', clothing: '月影禮服', ring: '月輝戒指', earrings: '新月耳墜', relic: '月影天球儀' },
    ember:      { head: '赤焰王冠', necklace: '焰晶項鍊', clothing: '緋焰大衣', ring: '赤晶戒指', earrings: '焰滴耳墜', relic: '熔焰沙漏' },
    starmetal:  { head: '星輝冠冕', necklace: '星芒項鍊', clothing: '星月禮袍', ring: '星環雙戒', earrings: '星芒耳墜', relic: '星環天球' },
    rose:       { head: '薔薇冠冕', necklace: '薔薇項鍊', clothing: '薔薇禮服', ring: '薔薇戒指', earrings: '薔薇耳墜', relic: '永恆薔薇罩' },
    butterfly:  { head: '幻蝶冠冕', necklace: '幻蝶項鍊', clothing: '幻蝶禮服', ring: '幻蝶戒指', earrings: '幻蝶耳墜', relic: '蝶夢香水瓶' },
    whiteTea:   { head: '白茶花冠', necklace: '白茶項鍊', clothing: '白茶禮服', ring: '白茶戒指', earrings: '珍珠耳墜', relic: '白茶茶壺' },
    pzCombo: { head: '花環髮冠', necklace: '花語項鍊', clothing: '花舞禮服', ring: '花冠戒指', earrings: '花瓣耳墜', relic: '花環天球' },
    pzTime: { head: '時針髮冠', necklace: '沙漏項鍊', clothing: '齒輪禮袍', ring: '沙漏戒指', earrings: '沙漏耳墜', relic: '時之沙漏' },
    pzHeart: { head: '守心冠冕', necklace: '天使心項鍊', clothing: '守心禮服', ring: '守心戒指', earrings: '心形耳墜', relic: '天使心聖盃' },
    pzColor: { head: '三色珠冠', necklace: '共鳴珠項鍊', clothing: '彩珠禮袍', ring: '虹彩戒指', earrings: '雙晶耳墜', relic: '共鳴天球' },
    pzShield: { head: '破盾冠冕', necklace: '劍翼項鍊', clothing: '破盾戰袍', ring: '赤刃戒指', earrings: '赤刃耳墜', relic: '破盾徽章' },
    pzBoss: { head: '獵手冠冕', necklace: '獵星項鍊', clothing: '獵手大衣', ring: '紫晶獵戒', earrings: '紫晶耳墜', relic: '獵星羅盤' },
    chTime: { head: '時鐘髮冠', necklace: '沙漏墜鍊', clothing: '延時禮袍', ring: '時鐘戒指', earrings: '延時耳墜', relic: '延時天球' },
    chLong: { head: '鏈心冠冕', necklace: '鏈心項鍊', clothing: '長鏈禮服', ring: '鏈心戒指', earrings: '翼心耳墜', relic: '鏈心聖盃' },
    chRhythm: { head: '節奏耳機', necklace: '高音譜項鍊', clothing: '節奏禮服', ring: '琴鍵戒指', earrings: '譜號耳墜', relic: '留聲機' },
    chHeart: { head: '心鏈冠冕', necklace: '心鏈項鍊', clothing: '心鏈禮服', ring: '翼心戒指', earrings: '心鏈耳墜', relic: '心鏈聖盃' },
    chFirst: { head: '先鋒冠冕', necklace: '先鋒星墜', clothing: '先鋒軍裝', ring: '先鋒星戒', earrings: '先鋒耳墜', relic: '先鋒星盤' },
    chBoss: { head: '狼月冠冕', necklace: '狼月項鍊', clothing: '狼月大衣', ring: '狼首戒指', earrings: '月牙耳墜', relic: '嘯月之月' },
    tpBig: { head: '疾點護目鏡', necklace: '齒輪懷錶', clothing: '疾點外套', ring: '疾點指環', earrings: '齒輪耳墜', relic: '疾點晶燈' },
    tpFever: { head: '貓耳耳機', necklace: '唱片項鍊', clothing: '節拍外套', ring: '雙碟戒指', earrings: '音頻耳墜', relic: '狂熱唱盤' },
    tpCombo: { head: '迴旋環冠', necklace: '漩渦項鍊', clothing: '迴旋禮服', ring: '漩渦戒指', earrings: '螺旋耳墜', relic: '迴旋天球' },
    tpHeart: { head: '甜心蝴蝶結', necklace: '甜心項鍊', clothing: '甜心洋裝', ring: '甜心戒指', earrings: '蝴蝶結耳墜', relic: '甜心糖瓶' },
    tpRage: { head: '逆境冠冕', necklace: '血晶項鍊', clothing: '逆境戰袍', ring: '碎心戒指', earrings: '血晶耳墜', relic: '血之沙漏' },
    tpBoss: { head: '星墜冠冕', necklace: '星墜項鍊', clothing: '星墜大衣', ring: '星墜戒指', earrings: '星墜耳墜', relic: '星墜天球' }
  };
  const SLOT_NAME = { head: '頭飾', necklace: '項鍊', clothing: '服飾', ring: '戒指', earrings: '耳飾', relic: '聖物' };
  function gearName(slot, rarity, setId) {
    if (setId && SET_PIECE_NAMES[setId] && SET_PIECE_NAMES[setId][slot]) return SET_PIECE_NAMES[setId][slot];
    if (setId && SETS[setId]) return SETS[setId].name + '・' + (SLOT_NAME[slot] || slot);
    const base = GEAR_TABLE[slot] && GEAR_TABLE[slot][rarity];
    return base ? base.name : null;
  }
  /* 舊存檔裡的名字改成新規則(只改顯示名稱,不動數值);回傳改了幾件 */
  function renameAll(save) {
    const items = save && save.gear && save.gear.items; if (!items) return 0;
    let n = 0;
    Object.keys(items).forEach(uid => {
      const it = items[uid]; if (!it || !it.slot) return;
      const want = gearName(it.slot, it.rarity, it.setId);
      if (want && it.name !== want) { it.name = want; n++; }
    });
    return n;
  }
  /* opts = { rarity: 'R'|'SR'|'UR', setId?: 套裝(不給 = 隨機,null = 無套裝), slot?: 部位(不給 = 六選一), source?: 來源標記 } */
  function grantGear(save, opts, rng) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    opts = opts || {};
    const R = typeof rng === 'function' ? rng : Math.random;
    const rarity = opts.rarity;
    if (!['R', 'SR', 'UR'].includes(rarity)) return { ok: false, err: 'invalid-gear-rarity' };
    const slot = opts.slot == null ? SLOTS[Math.min(SLOTS.length - 1, Math.floor(Math.max(0, Number(R()) || 0) * SLOTS.length))].id : opts.slot;
    if (!SLOT_IDS.has(slot)) return { ok: false, err: 'invalid-item-slot' };
    const setId = opts.setId === undefined ? rollSetId(R) : opts.setId;
    if (setId !== null && !Object.prototype.hasOwnProperty.call(SETS, setId)) return { ok: false, err: 'invalid-set-id' };
    if (Object.keys(save.gear.items).length >= MAX_ITEMS) return { ok: false, err: 'inventory-full', limit: MAX_ITEMS };
    const next = clone(save);
    let seq = Math.max(1, Number(next.gear.nextUid) | 0), uid;
    do { uid = 'drop_' + String(seq++).padStart(8, '0'); } while (Object.prototype.hasOwnProperty.call(next.gear.items, uid));
    const stat = clone(GEAR_TABLE[slot][rarity].stat);
    const excluded = Object.keys(stat).map(k => ({ hp: 'hpPct', atk: 'atkPct', def: 'defPct' })[k]);
    next.gear.items[uid] = {
      id: uid, name: gearName(slot, rarity, setId), slot, rarity, setId, mainStat: stat,
      // 副屬性真正隨機:種子 = 裝備編號 + 這次掉落另外抽的亂數(只用編號的話,每個玩家第 N 件會一模一樣)。抽完存在裝備上,之後固定不變。
      subStats: rollSubstats(rarity, uid + ':' + Math.floor((Number(R()) || 0) * 4294967296), excluded), locked: false, createdAt: Date.now(),
      source: String(opts.source || 'drop').slice(0, 40)
    };
    next.gear.nextUid = seq;
    return { ok: true, save: next, uid, item: next.gear.items[uid] };
  }

  function grantLegacyDrop(save, legacyId, definition, count) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    if (typeof legacyId !== 'string' || !legacyId.trim() || !definition || typeof definition !== 'object') {
      return { ok: false, err: 'invalid-legacy-drop' };
    }
    count = count == null ? 1 : Number(count);
    if (!Number.isInteger(count) || count < 1 || count > 999) return { ok: false, err: 'invalid-drop-count' };
    const slotMap = { w: 'ring', a: 'clothing', x: 'necklace' };
    const rarity = definition.rar;
    if (!Object.prototype.hasOwnProperty.call(RARITY, rarity)) return { ok: false, err: 'invalid-legacy-rarity' };
    const setId = definition.setId == null ? null : definition.setId;
    if (setId !== null && !Object.prototype.hasOwnProperty.call(SETS, setId)) return { ok: false, err: 'invalid-set-id' };
    if (definition.slot !== 'rune' && !slotMap[definition.slot]) return { ok: false, err: 'unmapped-legacy-slot' };
    const stat = definition.stat && typeof definition.stat === 'object' && !Array.isArray(definition.stat) ? definition.stat : {};
    for (const key of Object.keys(stat)) {
      if (!['hp', 'atk', 'def'].includes(key) || !Number.isFinite(Number(stat[key]))) return { ok: false, err: 'invalid-legacy-main-stat' };
    }
    if (Object.keys(save.gear.items).length + count > MAX_ITEMS) return { ok: false, err: 'inventory-full', limit: MAX_ITEMS };
    const next = clone(save);
    let seq = Math.max(1, Number(next.gear.nextUid) | 0);
    const granted = [];
    for (let i = 0; i < count; i++) {
      let uid, ordinal;
      do { ordinal = seq++; uid = 'drop_' + String(ordinal).padStart(8, '0'); }
      while (Object.prototype.hasOwnProperty.call(next.gear.items, uid));
      const slot = definition.slot === 'rune' ? ((ordinal % 2) ? 'earrings' : 'relic') : slotMap[definition.slot];
      const excluded = Object.keys(stat).map(k => ({ hp: 'hpPct', atk: 'atkPct', def: 'defPct' })[k]);
      const subStats = rollSubstats(rarity, uid, excluded);
      next.gear.items[uid] = {
        id: uid, legacyId, name: String(definition.name || legacyId).slice(0, 80),
        slot, rarity, setId, mainStat: clone(stat), subStats,
        locked: false, createdAt: Date.now() + i, source: 'stage-drop'
      };
      granted.push(uid);
    }
    next.gear.nextUid = seq;
    return { ok: true, save: next, uids: granted, count: granted.length };
  }

  function listItems(save, filter) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    const f = filter && typeof filter === 'object' ? filter : {};
    const equipped = equippedIndex(save.gear);
    const all = Object.keys(save.gear.items).map(uid => ({ uid, item: save.gear.items[uid], equipped: equipped[uid] || null })).filter(x => !!x.item);
    const items = all.filter(entry => {
      const item = entry.item;
      if (f.slot && item.slot !== f.slot) return false;
      if (f.rarity && item.rarity !== f.rarity) return false;
      if (f.setId === 'none' && item.setId) return false;
      if (f.setId && f.setId !== 'none' && item.setId !== f.setId) return false;
      if (f.locked !== undefined && !!item.locked !== !!f.locked) return false;
      if (f.equipped === true && !entry.equipped) return false;
      if (f.equipped === false && entry.equipped) return false;
      return true;
    });
    const score = entry => Object.values(entry.item.mainStat || {}).reduce((n,v)=>n+(Number(v)||0),0) +
      (entry.item.subStats || []).reduce((n,x)=>n+(x&&x.value!=null?(Number(x.value)||0):0),0);
    const sort = f.sort || 'rarity';
    items.sort((a,b) => {
      if (sort === 'newest') return (Number(b.item.createdAt)||0)-(Number(a.item.createdAt)||0) || String(b.uid).localeCompare(String(a.uid));
      if (sort === 'totalStat') return score(b)-score(a) || (RARITY[b.item.rarity]||0)-(RARITY[a.item.rarity]||0);
      return (RARITY[b.item.rarity]||0)-(RARITY[a.item.rarity]||0) || score(b)-score(a);
    });
    return { ok: true, total: items.length, inventoryTotal: all.length, items };
  }

  function compareItems(save, uidA, uidB) {
    if (!v2Ready(save)) return { ok: false, err: 'v2-save-not-ready' };
    const a = save.gear.items[uidA], b = save.gear.items[uidB];
    if (!a || !b) return { ok: false, err: 'item-not-owned' };
    if (a.slot !== b.slot) return { ok: false, err: 'slot-mismatch' };
    function stats(item) {
      const out = {};
      // Main stats scale with enhancement; substats do not. Compare effective values,
      // otherwise a +5 item is displayed as if it still had its unenhanced main stat.
      const level = Math.max(0, Math.min(ENHANCEMENT.max, Number(item.enhancementLevel) || 0));
      const mainMultiplier = 1 + ENHANCEMENT.per * level;
      Object.keys(item.mainStat || {}).sort().forEach(k => {
        const n = Number(item.mainStat[k]) * mainMultiplier;
        if (Number.isFinite(n)) out[k] = n;
      });
      (item.subStats || []).forEach(s => {
        if (s && s.stat && s.value !== null && s.value !== undefined && Number.isFinite(Number(s.value))) {
          out[s.stat] = (out[s.stat] || 0) + Number(s.value);
        }
      });
      return out;
    }
    const sa = stats(a), sb = stats(b), keys = Array.from(new Set(Object.keys(sa).concat(Object.keys(sb)))).sort();
    return { ok: true, slot: a.slot,
      a: { uid: uidA, rarity: a.rarity, enhancementLevel: Math.max(0, Math.min(ENHANCEMENT.max, Number(a.enhancementLevel) || 0)), stats: sa },
      b: { uid: uidB, rarity: b.rarity, enhancementLevel: Math.max(0, Math.min(ENHANCEMENT.max, Number(b.enhancementLevel) || 0)), stats: sb },
      delta: Object.fromEntries(keys.map(k => [k, (sb[k] || 0) - (sa[k] || 0)])) };
  }

  function countEquippedSets(gear, charId) {
    const counts = Object.create(null);
    if (!gear || Number(gear.version) !== VERSION || !gear.items || !gear.equipped) return counts;
    const slots = gear.equipped[charId] || {};
    const seen = Object.create(null);
    Object.keys(slots).forEach(slot => {
      const uid = slots[slot], item = gear.items[uid];
      if (typeof uid !== 'string' || seen[uid]) return;
      if (!item || item.id !== uid || item.slot !== slot || !SLOTS.some(x => x.id === slot)) return;
      if (!Object.prototype.hasOwnProperty.call(SETS, item.setId)) return;
      seen[uid] = true;
      counts[item.setId] = (counts[item.setId] || 0) + 1;
    });
    return counts;
  }

  /* Return threshold definitions plus mode support for the character's currently equipped sets.
   * Effects marked active:false are displayable but must not be applied by combat callers.
   */
  function equippedSetEffects(gear, charId, mode) {
    const counts = countEquippedSets(gear, charId), result = {};
    Object.keys(counts).sort().forEach(setId => {
      result[setId] = {
        pieceCount: counts[setId],
        effects: activeSetEffects(setId, counts[setId], mode)
      };
    });
    return result;
  }

  function statBonus(gear, charId) {
    // Values are ratios: 0.05 means +5%. Percentage substats are converted
    // here once, then consumed by charStats / the battle unit constructors.
    const out = {
      hp: 0, atk: 0, def: 0, speed: 0, critRate: 0, critDamage: 0,
      effectHit: 0, effectResist: 0, energyRegen: 0, healingBonus: 0, reactDmg: 0
    };
    if (!gear || Number(gear.version) !== VERSION || !gear.items || !gear.equipped) return out;
    const slots = gear.equipped[charId] || {};
    Object.keys(slots).forEach(slot => {
      const uid = slots[slot], item = gear.items[uid];
      if (!item || item.id !== uid || item.slot !== slot || !SLOTS.some(x => x.id === slot)) return;
      const stats = item.mainStat || {};
      const level = Math.max(0, Math.min(ENHANCEMENT.max, Number(item.enhancementLevel) || 0));
      const multiplier = 1 + ENHANCEMENT.per * level;
      ['hp', 'atk', 'def'].forEach(key => {
        const value = Number(stats[key]) * multiplier;
        if (Number.isFinite(value) && value > 0 && value <= 100 * multiplier) out[key] += value / 100;
      });
      const subMap = {
        hpPct: 'hp', atkPct: 'atk', defPct: 'def',
        critRate: 'critRate', critDamage: 'critDamage', speed: 'speed',
        effectHit: 'effectHit', effectResist: 'effectResist',
        energyRegen: 'energyRegen', healingBonus: 'healingBonus', reactDmg: 'reactDmg'
      };
      (Array.isArray(item.subStats) ? item.subStats : []).forEach(sub => {
        const key = sub && subMap[sub.stat];
        const value = sub && sub.value !== null && sub.value !== undefined ? Number(sub.value) : NaN;
        if (key && Number.isFinite(value) && value > 0 && value <= 100) out[key] += value / 100;
      });
    });
    return out;
  }

  // Combat conversion helpers shared by the live battle engine and deterministic tests.
  // Chance is a probability in [0,1]; equipment hit/resist are ratios (0.10 = 10%).
  function resolveEffectChance(baseChance, effectHit, effectResist) {
    const base = baseChance == null ? 1 : Number(baseChance);
    const hit = Number(effectHit) || 0, resist = Number(effectResist) || 0;
    return Math.max(0, Math.min(1, (Number.isFinite(base) ? base : 1) +
      Math.max(0, Math.min(1, hit)) - Math.max(0, Math.min(1, resist))));
  }
  // The fixed 0–100 energy meter treats +100% as the maximum useful regeneration bonus.
  function scaleEnergyGain(amount, energyRegen) {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) return Number.isFinite(n) ? n : 0;
    const bonus = Number(energyRegen) || 0;
    return n * (1 + Math.max(0, Math.min(1, bonus)));
  }

  function equippedIndex(gear) {
    const out = Object.create(null);
    if (!gear || !gear.equipped) return out;
    Object.keys(gear.equipped).forEach(charId => Object.keys(gear.equipped[charId] || {}).forEach(slot => {
      const uid = gear.equipped[charId][slot];
      if (typeof uid === 'string' && !out[uid]) out[uid] = { charId, slot };
    }));
    return out;
  }

  const API = Object.freeze({
    version: VERSION, SLOTS, RARITY, SUBSTAT_COUNT, SUBSTAT_POOL, SUBSTAT_ROLL_RANGE,
    DROP_RATES, SETS, LEGACY_SLOT_MAP, LEGACY_TYPE_MAP,
    MAX_ITEMS, SALVAGE_WARNING_AT, PREF_WEIGHTS, substatCount, rollSubstats, setSupport, activeSetEffects, countEquippedSets, equippedSetEffects, combatSetBonuses, bonusForCharacter, statBonus, equippedIndex,
    validateOwnership, equip, unequip, setLocked, compareItems, grantItem, grantLegacyDrop, grantGear, GEAR_TABLE, gearName, renameAll, CORE_SET_IDS, MODE_SET_IDS, ELEM_SET_IDS, STYLE_SET_IDS, listItems, inventoryStatus, trimInventory,
    FUSION, fusionStock, fuse, fitSetValue, FIT_SETS,
    scoreItem, optimizeCharacter, optimizeTeam, restoreOptimization, salvageMany,
    rollEquipmentRarity, rollSetId, resolveEffectChance, scaleEnergyGain, ENHANCEMENT, SALVAGE, enhancementCost, enhanceItem, salvageItem, calculateEnhancementRefund, migratePreview, commit, rollback,
    flags: { enabled: false }   // live-game switch: migration is wired into the save loader but stays OFF until release
  });
  DC.EquipV2Draft = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
