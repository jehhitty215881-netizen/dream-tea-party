# Dream Tea Party — Architecture Roadmap

Updated: 2026-12-19

## Engineering goal

Gradually turn the static-site RPG into a modular, testable game codebase **without changing gameplay, save formats, balance, or the current screen layout during extraction work**.

This project is intentionally still deployable as a static GitHub Pages site. The first refactoring stages therefore keep classic scripts and the existing `globalThis.DC` namespace; no bundler, server, framework, or package manager is required.

## Baseline observed on `main`

- `index.html`: about 710 KB / 8,065 lines, containing 30 inline script blocks plus 3 external JavaScript modules.
- `dream-tea-party.css`: about 311 KB in one stylesheet.
- Existing external modules: equipment V2 draft, battle-stage picker, equipment V2 UI.
- Existing test coverage is strongest around equipment migration/inventory/sets and PWA release smoke. The workflow runs Node tests and a Playwright browser E2E suite.
- `README.md` documents that the app is static and currently has no build step or `package.json`.

The GitHub language percentages are not a code-quality score. They mostly reflect that HTML/CSS are currently the large delivery files while much of the game logic is embedded in inline scripts.

## First completed extraction slice

- Extracted the battle visual effects API (`DC.FX`) and level-up / breakthrough feedback API (`DC.Feel`) into `feedback-effects.js`.
- Kept the script at the same execution point in document order, preserving initialization timing and public global API names.
- Added the module to the Service Worker app-shell precache and bumped the cache version so clients do not mix the old and new app shell.
- Extended release smoke checks to require the external module and its precache entry.
- No gameplay rules, combat calculations, save keys, save schema, CSS layout, or visual effect implementation are intentionally changed.

## Target module boundaries

| Area | Responsibility | Current source / eventual home |
| --- | --- | --- |
| Game data | Character, enemy, skill, stage and balance definitions | Inline data blocks; later `src/data/` |
| Core rules | Character stats, growth, economy, stage generation | Inline core block; later `src/core/` |
| Battle engines | Puzzle, auto, chain and tap rules; deterministic resolution | Inline battle blocks; later `src/battle/` |
| Save & progression | Normalization, backup/import, rewards, missions, achievements | Inline game/save blocks; later `src/systems/` |
| Equipment | Inventory, equip/unequip, stats, sets, migration | `equipment-v2-draft.js`, `equipment-v2-ui.js`; later `src/systems/equipment/` |
| UI screens | Home, roster, codex, summon, missions, equipment, battle screens | Inline UI blocks; later `src/ui/` |
| Platform | PWA, service worker, audio, diagnostics | `sw.js` and inline platform blocks; later `src/platform/` |
| Feedback | Battle particles, level-up and breakthrough feedback | `feedback-effects.js` |

## Refactoring sequence

1. **Low-risk presentation/platform slices** — extract self-contained feedback and audio modules. Preserve global APIs and script order. Add each new file to Service Worker precache and release smoke checks.
2. **Pure rule engines** — isolate shared stat formulas and battle calculations. Add deterministic unit fixtures before changing callers.
3. **Save and progression services** — define explicit read/write boundaries; retain old save keys and import/export compatibility. Never auto-migrate player data as part of code movement.
4. **Data registries** — separate generated data from runtime logic; keep generated files read-only and update their source generators instead.
5. **UI screens** — extract one screen at a time behind the existing `DC.UI` API. Preserve DOM IDs, navigation, responsive behavior, and accessibility.
6. **CSS organization** — split by component only after selector ownership and cascade dependencies are inventoried. Keep final CSS load order stable; do not rename classes in the same change as extraction.
7. **Optional build tooling** — consider modules/bundling only after the static-site test suite can prove the output is equivalent. This is not required for the current architecture cleanup.

## Non-negotiable safety rules

- One extraction per PR; no simultaneous redesign, rebalance, save migration, and module movement.
- Preserve the `DC` namespace contract until callers have been migrated and tested.
- Keep generated data blocks generated; edit their source data/generator, not generated output.
- Do not change `dreamcards_save_v1`, save fields, migration flags, or import/export behavior during structural refactors.
- Every new runtime file must be referenced by `index.html`, included in the Service Worker core cache, and checked by `tests/release_smoke.js`.
- Require the existing Node tests, PWA smoke test, and browser E2E suite to pass before merge/deploy.
- Keep a rollback path: revert the extraction commit without requiring a data migration.

## Next recommended slices

- Extract the Web Audio sound effects and background music into a single audio/platform module, retaining `DC.SFX`, `DC.BGM` and existing event names exactly.
- Then isolate the pure character-stat and battle-unit construction functions with table-driven tests before touching combat mechanics.


## Hybrid renderer foundation (first implementation slice)

- Added `#pixi-stage` with a transparent `#pixi-canvas` as the bottom visual layer inside `#app`.
- Added `renderer-stage.js` as a backend-neutral bootstrap with a 480×800 logical design space, capped device-pixel ratio, ResizeObserver/window resize handling, contain scaling, and logical/screen coordinate conversion.
- Existing `#screens`, `#nav`, `#layer`, buttons, forms, text, and accessibility remain in DOM above the canvas. The canvas is `aria-hidden` and `pointer-events:none`.
- This slice intentionally draws no replacement artwork and does not yet load PixiJS. It validates the viewport, stacking, and coordinate contract before selecting and integrating a pinned PixiJS runtime in the next renderer slice.
- The Service Worker precaches the bootstrap and uses a new cache version; release smoke checks verify stage placement, script existence, and precache coverage.
