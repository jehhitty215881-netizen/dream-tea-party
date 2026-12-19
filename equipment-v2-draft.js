/* Dream Tea Party — Equipment System V2 integration draft
 * Isolated from the live game. No automatic save migration or combat hooks are installed.
 * See docs/equipment-v2-handoff.md before integrating.
 */
(function (root) {
  'use strict';
  const DC = root.DC = root.DC || {};
  if (DC.EquipV2Draft) return;

  const VERSION = 2;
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
    'speed', 'effectHit', 'effectResist', 'energyRegen', 'healingBonus'
  ]);
  // Equipment-only rarity table. Never merge this into character gacha CFG.rar / D.RAR.
  const DROP_RATES = Object.freeze({ UR: 0.02, SR: 0.12, R: 0.36 });
  const SETS = Object.freeze({
    moonflower: {
      name: '月影花冠',
      two: { stat: 'critRate', value: 5, unit: '%' },
      four: { trigger: 'crit', effect: 'attackUp', value: 10, turns: 2 },
      support: { puzzle: [false, false], chain: [false, false], tap: [false, false], auto: [true, true] }
    },
    ember: {
      name: '赤焰茶晶',
      two: { stat: 'dotDamage', value: 10, unit: '%' },
      four: { trigger: 'dotTick', chance: 20, effect: 'bonusDotHit', value: 1 },
      support: { puzzle: [true, true], chain: [true, true], tap: [true, true], auto: [true, true] }
    },
    starmetal: {
      name: '星月秘銀',
      two: { stat: 'energyRegen', value: 10, unit: '%' },
      four: { trigger: 'ultimate', effect: 'speedUp', value: 10, turns: 2 },
      support: { puzzle: [true, false], chain: [true, false], tap: [true, false], auto: [true, true] }
    },
    rose: {
      name: '皇家薔薇',
      two: { stat: 'hpPct', value: 12, unit: '%' },
      four: { trigger: 'hitTaken', effect: 'shield', value: 8, basis: 'maxHpPct' },
      support: { puzzle: [true, false], chain: [true, false], tap: [true, false], auto: [true, true] }
    },
    butterfly: {
      name: '幻蝶夢境',
      two: { stat: 'effectHit', value: 10, unit: '%' },
      four: { trigger: 'controlSuccess', effect: 'teamSpeedUp', value: 5, turns: 1 },
      support: { puzzle: [false, false], chain: [false, false], tap: [false, false], auto: [true, true] }
    },
    whiteTea: {
      name: '聖潔白茶',
      two: { stat: 'healingBonus', value: 10, unit: '%' },
      four: { trigger: 'healAlly', effect: 'targetDamageReduction', value: 10, turns: 1 },
      // Four-piece remains disabled in puzzle modes until the shared-health damage-reduction hook is verified.
      support: { puzzle: [true, false], chain: [true, false], tap: [true, false], auto: [true, true] }
    }
  });
  const LEGACY_SLOT_MAP = Object.freeze({ w: 'ring', a: 'clothing', x: 'necklace', r1: 'earrings', r2: 'relic' });
  const LEGACY_TYPE_MAP = Object.freeze({ w: 'ring', a: 'clothing', x: 'necklace' });
  const OLD_SLOT_ORDER = Object.freeze(['w', 'a', 'x', 'r1', 'r2']);

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function hash32(input) {
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seeded(seed) {
    let x = seed >>> 0;
    return function () { x += 0x6D2B79F5; let t = x; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function substatCount(rarity) { return SUBSTAT_COUNT[rarity] || 0; }
  function rollSubstats(rarity, seed, exclude) {
    const pool = SUBSTAT_POOL.filter(k => !(exclude || []).includes(k));
    const rng = seeded(hash32(String(seed)));
    const out = [];
    while (out.length < Math.min(substatCount(rarity), pool.length)) {
      const i = Math.floor(rng() * pool.length);
      out.push({ stat: pool.splice(i, 1)[0], value: null });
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
  function rollEquipmentRarity(rng) {
    const r = (rng || Math.random)();
    if (r < DROP_RATES.UR) return 'UR';
    if (r < DROP_RATES.UR + DROP_RATES.SR) return 'SR';
    if (r < DROP_RATES.UR + DROP_RATES.SR + DROP_RATES.R) return 'R';
    return null;
  }

  /* Refund is a one-time reconstruction from the old enhancement formula:
   * each level costs baseGold * level and consumes one duplicate copy.
   * eqLv is keyed by item ID, so refund once per ID, never once per instance.
   * Callers must pass the actual historical ENH constants and audited item definitions.
   */
  function calculateEnhancementRefund(eqLv, legacyItems, enh) {
    const goldByRarity = enh && enh.gold || {};
    const max = Math.max(0, Number(enh && enh.max) || 0);
    const result = { gold: 0, duplicateCopies: {}, entries: [], warnings: [] };
    Object.keys(eqLv || {}).sort().forEach(id => {
      const level = Math.max(0, Math.min(max, Number(eqLv[id]) | 0));
      if (!level) return;
      const def = legacyItems && legacyItems[id];
      if (!def || !Object.prototype.hasOwnProperty.call(goldByRarity, def.rar)) {
        result.warnings.push('missing-refund-definition:' + id);
        return;
      }
      const copies = level;
      const gold = Number(goldByRarity[def.rar]) * level * (level + 1) / 2;
      result.gold += gold;
      result.duplicateCopies[id] = copies;
      result.entries.push({ legacyId: id, rarity: def.rar, level, gold, duplicateCopies: copies });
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
    if (next.eqv >= VERSION || (next.gearV2 && next.gearV2.version >= VERSION)) {
      return { save: next, alreadyMigrated: true, report: { created: 0, equipped: 0, warnings: [] } };
    }
    const defs = legacyItems || {};
    const inv = oldSave.inv && typeof oldSave.inv === 'object' ? oldSave.inv : {};
    const warnings = [];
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
        if (!rec) { warnings.push('missing-equipped-item:' + charId + ':' + oldSlot + ':' + oldId); return; }
        const targetSlot = LEGACY_SLOT_MAP[oldSlot];
        if (oldSlot === 'r1' || oldSlot === 'r2') {
          if (rec.def.slot !== 'rune') { warnings.push('equipped-slot-type-mismatch:' + charId + ':' + oldSlot); return; }
        } else if (rec.slot !== targetSlot) {
          warnings.push('equipped-slot-type-mismatch:' + charId + ':' + oldSlot); return;
        }
        if (rec.assigned.length >= rec.count) {
          warnings.push('over-equipped-unequipped:' + charId + ':' + oldSlot + ':' + oldId); return;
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

    const gear = { version: VERSION, items: {}, migration: {} };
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
    Object.keys(equippedByCharacter).forEach(charId => {
      next.owned[charId].eq2 = equippedByCharacter[charId];
    });

    const refund = calculateEnhancementRefund(oldSave.eqLv || {}, defs, enh || { max: 5, gold: { R: 2000, SR: 5000, UR: 12000 } });
    gear.migration = {
      version: VERSION, completed: false, previewOnly: true,
      legacySlotMap: clone(LEGACY_SLOT_MAP),
      runeInventoryRule: 'sorted-id-alternating-earrings-relic',
      overEquipRule: 'keep-stable-first-references-within-owned-count; unequip-excess',
      enhancementRefundPreview: refund,
      backup: { inv: clone(oldSave.inv || {}), eqLv: clone(oldSave.eqLv || {}), equipped: clone(Object.fromEntries(Object.keys(oldSave.owned).map(id => [id, oldSave.owned[id].eq || {}]))) }
    };
    next.gearV2 = gear;
    next.eqv = VERSION;
    return {
      save: next, alreadyMigrated: false,
      report: { created, equipped, warnings, refund }
    };
  }

  const API = Object.freeze({
    version: VERSION, SLOTS, RARITY, SUBSTAT_COUNT, SUBSTAT_POOL,
    DROP_RATES, SETS, LEGACY_SLOT_MAP, LEGACY_TYPE_MAP,
    substatCount, rollSubstats, setSupport, activeSetEffects,
    rollEquipmentRarity, calculateEnhancementRefund, migratePreview
  });
  DC.EquipV2Draft = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
