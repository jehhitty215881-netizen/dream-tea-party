# Equipment System V2 — Claude integration handoff

## Current draft
- Branch: `feature/equipment-system-v2-draft`
- Module: `equipment-v2-draft.js`
- Namespace: `DC.EquipV2Draft`
- `index.html` loads the module and delegates migration / set-support calls to it.
- Migration is still disabled by default (`DC.EquipV2Draft.flags.enabled === false`); no automatic live-save migration occurs unless explicitly enabled.
- The draft does not replace `DC.Equip` or install new combat hooks.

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
   - ember: 2-piece DoT bonus is enabled in all four modes; 4-piece extra DoT hit is enabled only in auto until the real DoT tick hook is verified.
   - starmetal: 2-piece energy regen enabled in puzzle/chain/tap; 4-piece speed disabled there.
   - rose: 2-piece HP enabled in puzzle/chain/tap; 4-piece personal shield disabled there.
   - butterfly: both thresholds disabled in puzzle/chain/tap because no verified control/effect-hit hooks exist.
   - whiteTea: 2-piece healing bonus enabled in puzzle/chain/tap; 4-piece damage reduction disabled there until shared-health mitigation is verified.
10. Refund preview uses old ENH constants and counts once per legacy item ID. Only gold is refunded; duplicate copies are not granted. The commit records the refund in the same migration transaction.

## Required integration work
- Test migration against real save fixtures: rune assignment, equipped-copy accounting, malformed saves, idempotence.
- Do not treat the preview marker as a production migration commit until backup, rollback, validation and import/export compatibility are implemented.
- Decide the user-facing release process for enabling migration; keep the feature flag OFF until all remaining release checks are complete.
- Decide how refunded duplicate copies become individual gear instances with stable UIDs.
- Define fixed main-stat values and substat ranges centrally from actual combat scales.
- Connect every substat through one authoritative stat aggregation function; verify crit, crit damage, speed, effect hit/resist, energy, healing and DoT against actual combat formulas.
- Keep `ENH` / `ENH.max` compatibility until all normalizers stop referencing it.
- Validate every set effect against actual trigger hooks. The support matrix is a conservative contract, not proof hooks exist.
- Implement equip, unequip, lock, salvage, compare and ownership validation.
- Add UI for migration preview / compensation summary before enabling migration for players.
- Expand fixtures for malformed saves and all edge cases; current browser fixture covers inventory accounting, rune mapping, duplicate references, idempotence and import/reload.

## Equipment set counting pass (2026-12-19)
- Existing six set definitions and their mode support matrix remain unchanged; this pass does not invent or rebalance any set effects.
- Added pure read-only `countEquippedSets(gear, charId)`: counts only registered `setId` values on valid, distinct equipped item UIDs whose item slot matches the equipped slot.
- Added pure read-only `equippedSetEffects(gear, charId, mode)`: returns each equipped set's piece count and 2pc/4pc threshold definitions with the existing per-mode `active` flags.
- Exposed both through `DC.Equip.setCounts(save, charId)` and `DC.Equip.equippedSetEffects(save, charId, mode)`.
- These functions are preview/data APIs only. They do not modify saves, apply stats, activate combat triggers, or change battle behaviour. Legacy migrated items have `setId: null` and therefore do not count toward a set.
- Atomic tests cover 2pc/4pc thresholds, per-mode support, missing characters, invalid slot references, unknown set IDs, and read-only behaviour.

## Explicit non-goals
- No character gacha probability changes.
- No changes to character base stats, skill multipliers, stage progress or puzzle mechanics.
- No enhancement system in V2.
- No guessed refund values or automatic migration on page load.
- No merge to `main` by this draft.

## Smoke-test expectations
- Current game behavior is unchanged while the migration flag is disabled.
- Migration preview does not mutate its input.
- Repeated previews produce identical UIDs, rune slots and substat selections.
- Equipped references never exceed old inventory quantities; excess references are removed and reported.
- Unworn runes alternate earrings/relic deterministically.
- Old inventory, eq and eqLv remain in the backup.
- Refund is gold-only and once per legacy item ID: gold = base × L(L+1)/2; duplicate copies are not refunded.
- If the refund would exceed the 1,000,000,000 gold cap, the entire migration is rejected without changing the save.
- Legacy drop probabilities remain unchanged; SSR is not rolled by the old drop table.
- UI and battle callers receive the same mode applicability from `setSupport`.

## Integration status (2026-12-19, second pass)
- `index.html` loads `equipment-v2-draft.js`; `D.Equip.setSupport(mode)` and `D.Equip.migrateV2(s)` delegate to it.
- Migration runs in `hubNorm` before `cleanInv`/`cleanEq`, and at the top of `cleanSave` on the raw import. **Gated by `DC.EquipV2Draft.flags.enabled` (default false)**: live game behaviour is unchanged until the flag is turned on.
- Commit is atomic on the live object (clone, then plain assignments): `S.gear`, `S.eqv=2`, gold refund, `S.eqRefund` and cleared `S.eqLv` land in one save. Old inv/eq/eqLv are in `S.gear.migration.backup`; released references in `S.gear.migration.released`.
- V2 equipment assignments live in `S.gear.equipped` (cleanSave rebuilds `owned[]`, so nothing V2 may live there).
- Refund is gold only. Ember 4pc is off in puzzle/chain/tap; whiteTea 2pc on (heal goes to one shared pool via `_heal`), 4pc off. No combat hook is wired yet.
- Tests run in GitHub Actions via `.github/workflows/equipment-v2.yml`.
- Latest CI run: atomic Node suite passed; browser E2E passed **20/20**, including load errors, migration flag OFF/ON, backup, overflow unequip, idempotence, reload persistence, set support and import.
- Atomic tests additionally cover over-cap rejection (no partial migration), exact-cap success and invalid negative balance.
- Local E2E still expects a server on `localhost:8765`; CI starts it automatically.

## Management integration pass (2026-12-19)
- Work is isolated on `feature/equipment-v2-management`, PR #8 (draft); no merge to `main` has been performed.
- Added copy-on-write `equip`, `unequip`, and `setLocked` APIs. They validate owned characters, item identity, six-slot membership, and duplicate equipped references. Replacing a slot returns the prior item to inventory (it remains in `gear.items`); moving a UID removes its old reference first.
- The Equipment Workshop exposes these actions only when the live save already contains committed V2 data. The legacy migration preview remains read-only.
- V2 legacy main stats now flow through `Game.eqb` into the existing `charStats` pipeline, so HP / ATK / DEF percentage main stats affect both auto and puzzle builds. The stored legacy item convention is preserved: `atk: 8` means +8%, converted to 0.08 at aggregation.
- Substat values remain null and have no combat effect yet. Crit, speed, effect hit/resist, energy regeneration, healing, DoT and set triggers are deliberately not guessed or wired until their ranges and authoritative hooks are audited.
- Migration flag remains OFF. No enhancement, salvage, drop-rate or character-gacha behaviour was changed.

## Equipment workshop set progress UI (2026-12-19)
- Added six set cards to the Equipment Workshop using the existing V.SETS definitions; each card shows the equipped count out of six, six slot markers, and the 2pc / 4pc effect descriptions.
- Counts are based on the currently selected character's equipped V2 gear. Legacy preview items have no registered setId, so they remain at zero.
- The UI labels threshold completion as a piece-count milestone only and explicitly warns that set effects are not yet applied in combat.
- Browser E2E adds a temporary in-memory V2 fixture, checks all six cards and the 2pc progress state, then restores the original save object without calling G.save().

## Auto-battle trigger audit (2026-12-19)
Audited the current Battle engine in index.html; this is a source-level hook map, not an implementation. No battle code was changed in this pass.

| Set trigger / effect | Existing candidate location | Integration notes / blocker |
| --- | --- | --- |
| Crit → attack up (moonflower 4pc) | dealDamage() after its crit roll | Must be player-side only; decide whether each critical hit refreshes duration, and avoid applying to enemy / familiar / reflected damage. |
| DoT tick → bonus hit (ember 4pc) | tick() where dot / curse calls hurt() | The DoT source UID is stored on the status. Must preserve source ownership, shield blocking, and avoid recursively triggering another DoT tick. |
| Ultimate → speed up (starmetal 4pc) | castUlt() after a successful ultimate | Must apply only after the ultimate is actually cast, not merely when energy reaches 100. |
| Hit taken → shield (rose 4pc) | hurt() after damage is accepted | Must distinguish an enemy direct hit from DoT, reflect, self-cost and other indirect damage; define whether a fully absorbed hit triggers it. |
| Control success → team speed (butterfly 4pc) | applyStatus() after a control status is actually applied | The method already returns null on immunity / resistance and returns the applied status on success; trigger only for player-caused control on enemies. |
| Heal ally → target damage reduction (whiteTea 4pc) | heal() after a real heal | There is no dedicated damage-reduction status / mitigation field. Do not approximate it with DEF-up; a separate damage-reduction mechanic and expiry rules are required. |

Additional two-piece audit notes:
- moonflower crit rate belongs in the unit's initial crit stat (mk() / battle unit construction), not as a post-hit patch.
- ember DoT damage must be included when applyStatus() calculates the stored DoT value.
- starmetal energy regeneration must cover the existing basic / skill / received-hit energy grants without double-counting.
- rose HP% must affect the unit's max-HP construction before current HP is initialized.
- butterfly effect hit needs a defined formula against target resistance; no authoritative effectHit stat currently exists in the inspected path.
- whiteTea healing bonus belongs in the source-aware heal() calculation and must not increase unrelated wave / passive heals unless intended.

Implementation order should follow the mode support matrix and add deterministic unit tests for each trigger, including negative cases (enemy source, resisted control, blocked DoT, zero heal, and non-player damage). Do not activate any set in live combat until those tests pass.

## First live set effect — Moonflower 2pc (2026-12-19)
- Added Game.autoUnitSpec(id) as the shared unit-spec builder for the real auto-battle entry and the auto-battle team simulator.
- When the selected character has at least two valid equipped moonflower items and setSupport('auto').moonflower.two.active is true, the generated unit spec receives +0.05 crit (the current 8% base becomes 13%, capped at 95%).
- Puzzle / chain / tap builds still use their separate PZ unit path and receive no Moonflower bonus, consistent with the existing support matrix.
- No 4pc trigger, other set bonus, substat, migration flag or live-save behavior was enabled by this change.
- Browser E2E verifies both the generated spec and a constructed Battle unit receive 13% crit at 2 pieces, then verifies one piece returns to the 8% base. The test fixture is restored without saving.

## Equipment combat-stat integration pass (2026-12-19)
- V2 equipment aggregation already returns effectHit, effectResist and energyRegen as ratios; this pass now carries them through charStats and unitSpec into the live auto-battle Battle units.
- Negative-status application chance is clamp(baseChance + source.effectHit - target.effectResist, 0, 1). Existing pchance remains the base chance; existing explicit status-resist effects and immunity checks remain in place. Guaranteed statuses remain RNG-neutral.
- Positive auto-battle energy gains are scaled by 1 + energyRegen, with total equipment regeneration capped at +100%. This applies to basic attacks, skills, first damaging hit per action, explicit energy effects and wave-clear energy rewards. Spending / resetting energy is not scaled.
- This integration is auto-battle only. Puzzle / chain / tap modes have no corresponding effect-hit / effect-resist status chance or fixed-point energy meter hook, so those stats remain informational there until those mode mechanics are separately audited.
- Tests cover chance boundaries, energy scaling, live Battle status application / resistance and +50% energy gain. The V2 migration flag remains OFF; no save format or legacy inventory changes.

## Equipment ownership audit hardening (2026-12-20)
- Strengthened V2 readiness checks to reject array-shaped item/equipped maps.
- Ownership validation now rejects malformed per-character slot maps, non-string or blank UIDs, missing item keys, non-object item records, and equipped dictionary keys whose item's canonical `id` differs.
- Equip and lock operations now fail closed on UID/item identity mismatch; lock, batch salvage, and inventory trimming also refuse to act when equipped ownership references are corrupt.
- These checks are validation-only: no saved fields, item values, slot IDs, set effects, rarity rates, or migration rules changed.
- Added deterministic Node regression tests for mismatched IDs, malformed UIDs/slot maps and no-mutation rejection paths.


## Four-piece combat effect status correction (2026-12-20)
- The six 4-piece effects are defined in set metadata, but the current battle runtime has no verified event hooks for their declared triggers (crit, DoT tick, ultimate, hit taken, control success, ally heal).
- Until each trigger is implemented and covered by battle-level tests, all 4-piece support flags are now false in every mode. This prevents UI/runtime helpers from reporting an effect as active when combat does not apply it.
- UI labels explicitly distinguish a completed 4-piece count from a combat effect that is still awaiting integration.
- Existing supported 2-piece effects and their mode matrix are unchanged. This is a status/accuracy correction, not a balance change.

## Equipment completion pass (2026-12-20)
- **All four modes**: the Puzzle engine (puzzle / chain / tap) now applies gear. Substats: crit (rate, ×1.5 + crit damage, orb attacks and skill damage), speed + energy regen = cooldown charge (accumulates; each full point removes one extra cooldown turn, max +1/turn), effect hit (skill DoT ×(1 + hit)), effect resist (team average, capped 60%, can block poison / cooldown-up / time-cut / heal-cut / seal / attack-down), healing bonus (heart recovery and skill heals). 2pc stat sets fold into those numbers.
- 4pc in the Puzzle engine: moonflower (crit → +10% atk 2 turns, refresh), ember (DoT tick → 20% extra tick), starmetal (skill cast → +10% charge 2 turns), rose (real hit taken → team shield 8% holder max HP, cap 30% team HP, absorbed hits do not retrigger), butterfly (delay/control skill → team +5% charge 1 turn), white tea (heal → 10% damage reduction this turn, no stacking). `setSupport` is now all-true in every mode.
- Zero gear = identical battles: verified by replaying bot runs (3 styles × 3 seeds) against the pre-change build. Gear code only touches the RNG when the unit actually has that stat.
- **Head slot drops**: `grantGear(save, {rarity, setId?, slot?, source}, rng)` creates native six-slot gear (`GEAR_TABLE`, names prefixed by set). Event and tower drops use it (random slot incl. head, random set).
- **Set dungeons** (`equipment-dungeon.js`, `D.Dungeon`): one per set, 10 tiers (≈ main stage 5…280), unlimited replays, every win drops one piece of that set; first clear of a tier +💎30 and at least SR; save `S.dg[setId]`. Entry: events sheet and the equipment workshop.
- **Main stages**: first clear per mode drops one piece; set fixed by stage number (`(n-1) % 6`), boss stages ≥ SR, every 50th UR.
- Tests: `tests/equipment_pz_gear.py`, `tests/equipment_dungeon.py` (in CI).

## Mode-exclusive sets (2026-12-20)
- 18 new sets, 6 per mode, defined in `MODE_SET_DEFS` (equipment-v2-draft.js). `support` is on only for their own mode; the original six are `CORE_SET_IDS` and still work everywhere.
- Puzzle: 連擊花環 pzCombo, 時之沙漏 pzTime, 心之守護 pzHeart, 珠色共鳴 pzColor, 破盾之刃 pzShield, 首領獵手 pzBoss.
- Chain: 連鎖延時 chTime, 長鏈之心 chLong, 連打節奏 chRhythm, 心鏈 chHeart, 先發制人 chFirst, 夢獵者 chBoss.
- Tap: 疾點手套 tpBig, 狂熱節拍 tpFever, 連點迴旋 tpCombo, 甜心點點 tpHeart, 逆境之刃 tpRage, 星墜獵手 tpBoss.
- Effects live in the Puzzle engine: `_modeSetMul` (damage), the constructor (move time / chain time / taps per turn / FEVER turns), `pzUnit` (heart sets: recovery +20%), `_settle` (heart 4pc guard) and `_hit` (shield breaker). Team-wide effects do not stack between holders.
- Sources: set dungeons (tabs 通用 / 轉珠 / 連線 / 點消) and main-stage first clears in puzzle/chain/tap (half the time the mode's own set, fixed per stage). `rollSetId` without a pool only rolls the six core sets.
- No art yet: items show slot icons until a 6×6 sheet per mode is sliced in.
- Tests: `tests/equipment_pz_gear.py` (mode-set section); no-gear battles verified identical to the previous build.

## 2026-12-24 戰鬥與裝備機制更新
- 自動戰鬥:裝備速度 / 套裝加速真的影響冷卻與額外行動(`Battle.quick`);智慧目標改成集火(`smartFoe`);單體攻擊溢傷 `CFG.spill` 50%。
- 轉珠類:有暴擊裝備就有 8% 基礎暴擊;命中一半算攻擊、抵抗一半算生命;速度 / 能量回復開場先累積冷卻進度。
- 套裝數值用「穿 / 不穿同種子」模擬重調;疾點手套 4 件改每波 +1 次;先發制人改減傷。
- `optimizeTeam/optimizeCharacter({ mode })` 走 `fitTeam`(套裝 + 模式 + 元素);估值表 `FIT_STATS` / `FIT_SETS` 改套裝後要重量。不給 mode = 舊演算法。
- `fuse(save, { rarity, setId, slot })`:R×5→SR、SR×5→UR、UR×3→UR,只吃閒置且沒上鎖的。

## 2026-12-24 第二輪:技能、關卡、秘境
- 轉珠類:`CFG.cdScale`(連線 .75、點消 .55)、`waveCd` 每波冷卻 -1、`timeAtk`(轉珠時間在連線 / 點消改成攻擊)、`overShield` 技能溢補變護盾。
- 自動:技能怒氣 30;同名領域弱的不蓋強的;持續傷害 / 持續治療每位角色各算各的。
- 關卡:`D.STAGE_TUNE`(300 關 × 4 模式,%)。校準法:每關找「隨機隊伍勝率 50%」的敵人強度,除以目標曲線;角色平衡大改後要重跑。`stageTuneAtk` = 攻擊吃多少校準。
- 元素茶會 `D.blessOf(n)`:第 6 關起非首領關,一種元素攻擊 / 回復 +20%(只在主線)。
- 秘境:`S.dgp` 連續沒出 UR 的次數,第 30 次必出;`Dungeon.sweep` 用主線的掃蕩次數。
- 連線的「連擊盾」改用畫面上的連擊數判定(以前第 100 關後有死關)。
