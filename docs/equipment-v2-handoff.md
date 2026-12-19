# Equipment System V2 — Claude integration handoff

## Current draft
- Branch: `feature/equipment-system-v2-draft`
- Module: `equipment-v2-draft.js`
- Namespace: `DC.EquipV2Draft`
- Latest implementation commit: `7a1ff31ba02c07ad414e101af8fa8cca23fba224`
- Isolated draft only: not imported by `index.html`, does not write localStorage, replace `DC.Equip`, or alter combat calculations.

## Existing-code facts checked
- Existing save fields: `owned[characterId].eq`, `inv`, `eqLv`.
- Old slots: `w` weapon, `a` armor, `x` accessory, `r1` rune I, `r2` rune II. Both rune slots accept the same `slot: 'rune'` item type.
- Existing rarities: R/SR/UR. Enhancement constants: max 5, per-level multiplier 20%, gold base R 2,000 / SR 5,000 / UR 12,000.
- Enhancement cost at each level is base gold × (current level + 1), plus one duplicate item. Cumulative refund estimate for level L: base × L(L+1)/2 gold and L duplicate copies, once per legacy item ID.
- Existing drop rates: UR 2%, SR 12%, R 36%.
- Legacy gear bonus currently passes only hp/atk/def percentages. New substats require battle-pipeline integration.
- Four modes: puzzle, auto, chain, tap.

## Decisions implemented in the draft
1. Six slots: head, necklace, clothing, ring, earrings, relic.
2. Legacy mapping: w → ring, a → clothing, x → necklace, r1 → earrings, r2 → relic. Head starts empty.
3. Equipped copies are allocated first in stable character-ID then fixed old-slot order. Any equipped reference exceeding old inventory quantity is unequipped and reported; no item is cloned.
4. Unworn legacy runes are assigned in sorted legacy item-ID order, alternating earrings then relic.
5. Old inventory, equipped fields and eqLv remain in the preview output as rollback evidence. Preview is not committed.
6. Legacy main stats are copied from base item definition `stat`, not enhanced `statOf`.
7. Legacy substat selection is deterministic from legacy item ID + instance ordinal. Values remain null pending stat-scale audit.
8. SSR is equipment-only. Existing drop rates remain UR 2% / SR 12% / R 36%; SSR is excluded from the legacy drop table. Never add equipment SSR to character gacha `CFG.rar` or `D.RAR`.
9. `setSupport(mode)` is the shared draft applicability matrix:
   - moonflower: auto only; puzzle crit effects disabled.
   - ember: both thresholds enabled in all four modes, pending confirmation of the real DoT tick hook.
   - starmetal: 2-piece energy regen enabled in puzzle/chain/tap; 4-piece speed disabled there.
   - rose: 2-piece HP enabled in puzzle/chain/tap; 4-piece personal shield disabled there.
   - butterfly: both thresholds disabled in puzzle/chain/tap because no verified control/effect-hit hooks exist.
   - whiteTea: 2-piece healing bonus enabled in puzzle/chain/tap; 4-piece damage reduction disabled there until shared-health mitigation is verified.
10. Refund preview uses old ENH constants and counts once per legacy item ID. It reports gold and duplicate copies but does not grant either. Verify historical formulas before production use.

## Required integration work
- Test migration against real save fixtures: rune assignment, equipped-copy accounting, malformed saves, idempotence.
- Do not treat the preview marker as a production migration commit until backup, rollback, validation and import/export compatibility are implemented.
- Grant refunds atomically with migration flags in one save operation. Use existing gold and item inventory only.
- Decide how refunded duplicate copies become individual gear instances with stable UIDs.
- Define fixed main-stat values and substat ranges centrally from actual combat scales.
- Connect every substat through one authoritative stat aggregation function; verify crit, crit damage, speed, effect hit/resist, energy, healing and DoT against actual combat formulas.
- Keep `ENH` / `ENH.max` compatibility until all normalizers stop referencing it.
- Validate every set effect against actual trigger hooks. The support matrix is a conservative contract, not proof hooks exist.
- Implement equip, unequip, lock, salvage, compare and ownership validation.
- Add migration preview and compensation summary before committing migration.
- Add tests with real old-save fixtures, all four modes, duplicate IDs and repeat imports.

## Explicit non-goals
- No character gacha probability changes.
- No changes to character base stats, skill multipliers, stage progress or puzzle mechanics.
- No enhancement system in V2.
- No guessed refund values or automatic migration on page load.
- No merge to `main` by this draft.

## Smoke-test expectations
- Current game behavior is unchanged while the draft module is not imported.
- Migration preview does not mutate its input.
- Repeated previews produce identical UIDs, rune slots and substat selections.
- Equipped references never exceed old inventory quantities; excess references are removed and reported.
- Unworn runes alternate earrings/relic deterministically.
- Old inventory, eq and eqLv remain in the backup.
- Refund is once per item ID: gold = base × L(L+1)/2, copies = L.
- Legacy drop probabilities remain unchanged; SSR is not rolled by the old drop table.
- UI and battle callers receive the same mode applicability from `setSupport`.

## Integration status (2026-12-19, second pass)
- `index.html` loads `equipment-v2-draft.js`; `D.Equip.setSupport(mode)` and `D.Equip.migrateV2(s)` delegate to it.
- Migration runs in `hubNorm` before `cleanInv`/`cleanEq`, and at the top of `cleanSave` on the raw import. **Gated by `DC.EquipV2Draft.flags.enabled` (default false)**: live game behaviour is unchanged until the flag is turned on.
- Commit is atomic on the live object (clone, then plain assignments): `S.gear`, `S.eqv=2`, gold refund, `S.eqRefund` and cleared `S.eqLv` land in one save. Old inv/eq/eqLv are in `S.gear.migration.backup`; released references in `S.gear.migration.released`.
- V2 equipment assignments live in `S.gear.equipped` (cleanSave rebuilds `owned[]`, so nothing V2 may live there).
- Refund is gold only. Ember 4pc is off in puzzle/chain/tap; whiteTea 2pc on (heal goes to one shared pool via `_heal`), 4pc off. No combat hook is wired yet.
- Tests: `node tests/equipment_v2_atomic.js`, `python3 tests/equipment_v2_e2e.py` (needs a local http.server on 8765).
