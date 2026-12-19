/* Dream Tea Party — Equipment System V2 draft
 * Isolated prototype. Does NOT replace DC.Equip, mutate saves on load, or change battle balance.
 * Claude integration handoff: docs/equipment-v2-handoff.md
 */
(function (root) {
  'use strict';
  const DC = root.DC = root.DC || {};
  if (DC.EquipV2Draft) return;

  const VERSION = 1;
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
  const SETS = Object.freeze({
    moonflower: { name: '月影花冠', tags: ['crit'], two: { stat: 'critRate', value: 5, unit: '%' }, four: { trigger: 'crit', effect: 'attackUp', value: 10, turns: 2, modes: ['auto'] } },
    ember: { name: '赤焰茶晶', tags: ['dot'], two: { stat: 'dotDamage', value: 10, unit: '%' }, four: { trigger: 'dotTick', chance: 20, effect: 'bonusDotHit', value: 1, modes: ['auto'] } },
    starmetal: { name: '星月秘銀', tags: ['energy', 'speed'], two: { stat: 'energyRegen', value: 10, unit: '%' }, four: { trigger: 'ultimate', effect: 'speedUp', value: 10, turns: 2, modes: ['auto'] } },
    rose: { name: '皇家薔薇', tags: ['tank', 'shield'], two: { stat: 'hpPct', value: 12, unit: '%' }, four: { trigger: 'hitTaken', effect: 'shield', value: 8, basis: 'maxHpPct', modes: ['auto'] } },
    butterfly: { name: '幻蝶夢境', tags: ['control'], two: { stat: 'effectHit', value: 10, unit: '%' }, four: { trigger: 'controlSuccess', effect: 'teamSpeedUp', value: 5, turns: 1, modes: ['auto'] } },
    whiteTea: { name: '聖潔白茶', tags: ['healing'], two: { stat: 'healingBonus', value: 10, unit: '%' }, four: { trigger: 'healAlly', effect: 'targetDamageReduction', value: 10, turns: 1, modes: ['auto'] } }
  });
  const LEGACY_SLOT_MAP = Object.freeze({ w: 'ring', a: 'clothing', x: 'necklace', r1: 'earrings', r2: 'relic' });
  const LEGACY_TYPE_MAP = Object.freeze({ w: 'ring', a: 'clothing', x: 'necklace', rune: 'relic' });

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
  function modeSupport(effect, mode) {
    const modes = effect && effect.modes;
    return !modes || modes.includes(mode);
  }
  function activeSetEffects(setId, pieceCount, mode) {
    const set = SETS[setId];
    if (!set) return [];
    return [
      ...(pieceCount >= 2 ? [{ threshold: 2, effect: set.two, active: modeSupport(set.two, mode) }] : []),
      ...(pieceCount >= 4 ? [{ threshold: 4, effect: set.four, active: modeSupport(set.four, mode) }] : [])
    ];
  }

  /* One-time, deterministic migration preview. It returns a NEW save object and never writes storage.
   * Legacy item stats/rarity are preserved verbatim. Old enhancement levels are retained as refund evidence,
   * not converted into live bonuses. A stable migration marker prevents rerolls on repeated calls.
   */
  function migratePreview(oldSave, legacyItems) {
    if (!oldSave || typeof oldSave !== 'object' || !oldSave.owned) throw new Error('invalid-save');
    const next = clone(oldSave);
    if (next.equipmentV2 && next.equipmentV2.version >= VERSION) {
      return { save: next, alreadyMigrated: true, report: { created: 0, equipped: 0, warnings: [] } };
    }
    const defs = legacyItems || {};
    const inv = oldSave.inv && typeof oldSave.inv === 'object' ? oldSave.inv : {};
    const usedById = Object.create(null);
    const records = Object.create(null);
    const warnings = [];
    let created = 0, equipped = 0;

    Object.keys(inv).sort().forEach(id => {
      const def = defs[id];
      const count = Math.max(0, Math.min(999, Number(inv[id]) | 0));
      if (!def || !count) { if (count && !def) warnings.push('missing-legacy-definition:' + id); return; }
      const mappedSlot = LEGACY_TYPE_MAP[def.slot];
      if (!mappedSlot) { warnings.push('unmapped-legacy-slot:' + id); return; }
      records[id] = [];
      for (let i = 0; i < count; i++) {
        const instanceId = 'legacy_' + id + '_' + String(i + 1).padStart(3, '0');
        records[id].push(instanceId);
        next.equipmentV2 = next.equipmentV2 || { version: VERSION, items: {}, migration: {} };
        next.equipmentV2.items[instanceId] = {
          id: instanceId, legacyId: id, name: def.name || id, slot: mappedSlot,
          rarity: def.rar || 'R', setId: null,
          mainStat: clone(def.stat || {}), subStats: [],
          locked: false, legacyEnhancementLevel: Math.max(0, Number(oldSave.eqLv && oldSave.eqLv[id]) | 0),
          createdAt: 0, source: 'legacy-migration'
        };
        created++;
      }
    });

    next.equipmentV2 = next.equipmentV2 || { version: VERSION, items: {}, migration: {} };
    Object.keys(oldSave.owned).sort().forEach(charId => {
      const oldEq = oldSave.owned[charId] && oldSave.owned[charId].eq || {};
      const mapped = {};
      Object.keys(oldEq).sort().forEach(oldSlot => {
        const targetSlot = LEGACY_SLOT_MAP[oldSlot];
        const oldId = oldEq[oldSlot];
        const list = records[oldId];
        const legacyDef = defs[oldId];
        const expectedSlot = legacyDef && LEGACY_TYPE_MAP[legacyDef.slot];
        if (!targetSlot || !expectedSlot || targetSlot !== expectedSlot || !list || !list.length) { warnings.push('unmapped-equipped-item:' + charId + ':' + oldSlot); return; }
        const instanceId = list.shift();
        if (!instanceId) { warnings.push('duplicate-equipped-over-inventory:' + charId + ':' + oldId); return; }
        mapped[targetSlot] = instanceId; equipped++;
      });
      if (Object.keys(mapped).length) next.owned[charId].eq2 = mapped;
    });
    next.equipmentV2.version = VERSION;
    next.equipmentV2.migration = {
      version: VERSION, completed: false, previewOnly: true,
      legacySlotMap: clone(LEGACY_SLOT_MAP),
      pendingEnhancementRefund: Object.keys(oldSave.eqLv || {}).map(id => ({
        legacyId: id, level: Math.max(0, Number(oldSave.eqLv[id]) | 0),
        status: 'needs-cost-audit'
      }))
    };
    return { save: next, alreadyMigrated: false, report: { created, equipped, warnings } };
  }

  const API = Object.freeze({
    version: VERSION, SLOTS, RARITY, SUBSTAT_COUNT, SUBSTAT_POOL, SETS,
    LEGACY_SLOT_MAP, LEGACY_TYPE_MAP, substatCount, rollSubstats,
    activeSetEffects, modeSupport, migratePreview
  });
  DC.EquipV2Draft = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
