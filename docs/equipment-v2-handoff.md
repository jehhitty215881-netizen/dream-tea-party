# Equipment System V2 — Claude merge handoff

## What this draft is
- Branch: `feature/equipment-system-v2-draft`
- New isolated module: `equipment-v2-draft.js`
- Namespace: `DC.EquipV2Draft`
- This is a first implementation draft, not a production-ready replacement.
- It deliberately does **not** load into `index.html`, replace `DC.Equip`, write to localStorage, change combat stats, or alter reward/drop rates. Claude should review and merge only after integration tests.

## Existing code facts verified in the current development branch
- The current game is a single large `index.html` with inline modules.
- Existing save key is `dreamcards_save_v1`.
- Character equipment is stored at `owned[characterId].eq`; inventory counts are in `S.inv`; enhancement levels are in `S.eqLv`.
- Existing slots are `w` weapon, `a` armor, `x` accessory, `r1` rune I, `r2` rune II.
- Existing rarity values are R/SR/UR. Existing equipment stats are percentage-style hp/atk/def.
- `DC.Game.stats()` passes `DC.Equip.bonus()` into `DC.charStats()`.
- The four modes are `puzzle`, `auto`, `chain`, `tap`. Only `auto` currently represents the separate auto-battle path in the event/tower routing; do not assume all effects can run in puzzle modes.
- Existing enhancement consumes a duplicate copy and gold, max +5; salvage returns existing gold/leaf rewards. The old `eqLv` stores enhancement level by equipment type ID.

## V2 draft included
- Six target slots: head, necklace, clothing, ring, earrings, relic.
- R/SR/SSR/UR rarity and substat counts 1/2/3/4.
- Ten proposed substat keys.
- Six set-effect definitions with 2-piece/4-piece thresholds.
- Mode support metadata; unsupported effects are reported inactive rather than silently translated.
- Deterministic substat selection helper (values remain null intentionally until the existing stat scale and combat formulas are audited).
- A non-destructive migration preview. It creates unique legacy instance IDs, maps old equipped slots, preserves legacy main stats/rarity/enhancement level evidence, and leaves old fields intact. It does not commit migration or grant refunds.

## Legacy slot proposal
- weapon (`w`) → ring
- armor (`a`) → clothing
- accessory (`x`) → necklace
- rune I (`r1`) → earrings
- rune II (`r2`) → relic
- head is a new empty slot
- Validate every equipped legacy item against its actual definition before accepting the mapping. Resolve inventory/slot conflicts and verify total equipped copies never exceed owned copies.

## Required review before integration
1. Confirm every legacy item definition and slot mapping. The migration helper currently expects the existing `ITEMS` object to be passed in as `legacyItems`.
2. Confirm the current battle stat pipeline and damage/status hooks. Do not claim crit, speed, control, shield, DoT, healing, or energy substats work until they affect the actual battle calculations.
3. Decide how each of puzzle/chain/tap handles each set effect. Current metadata marks auto-only effects as unsupported in the other modes; this is intentionally conservative.
4. Audit the exact old enhancement cost formula and historical spend trace before calculating compensation. The draft records levels for audit only; it does not guess or pay a refund.
5. Define fixed main-stat values and substat value ranges centrally, based on actual combat scales. The draft leaves rolled substat values null until this is done.
6. Add inventory instance operations (equip/unequip/lock/salvage/compare) with unique item IDs and enforce ownership invariants.
7. Add one-time migration versioning, backup/rollback, import/export compatibility, and idempotence tests before turning migration on.
8. Add UI only after the data model and battle integration are approved. Keep mobile portrait layout and full character art proportions.

## Important non-goals
- No change to character gacha rates, character base stats, skills, stage progress, or puzzle mechanics.
- No enhancement levels in V2.
- No invented refund currency or guessed compensation amounts.
- No automatic migration on page load.
- No changes to `main`; Claude owns the later merge/review step.

## Suggested smoke tests
- Fresh save and old save both load unchanged while this module is present but unused.
- Migration preview is deterministic across repeated calls and leaves its input object untouched.
- Every migrated equipped instance exists in the migrated item map.
- Equipped instances per legacy ID do not exceed old inventory quantity.
- Unknown legacy item IDs and invalid slots are reported as warnings, not silently deleted.
- A second migration preview recognizes the version marker and does not create duplicate items.
- Unsupported set effects return `active: false` for puzzle, chain, and tap.
