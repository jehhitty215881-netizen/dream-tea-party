# Dream Tea Party — Engine Migration / Phase 1

## Goal

Add an isolated Vite + TypeScript + PixiJS v8 entry without changing the current production game entry (`index.html`), save format, combat logic, or existing CSS.

## New files

- `engine-lab.html` — isolated browser entry for the renderer spike.
- `src/engine-lab/main.ts` — boots the lab.
- `src/renderer/PixiApp.ts` — PixiJS application lifecycle and responsive scene layout.
- `src/styles/engine-lab.css` — lab-only full-viewport host styles.
- `package.json`, `tsconfig.json`, `vite.config.mts` — toolchain setup.

## Local verification

1. Run `npm install`.
2. Run `npm run typecheck`.
3. Run `npm run dev:engine` and open `/engine-lab.html`.
4. Confirm the violet/gold panel renders.
5. Resize the browser and rotate a phone; the panel should remain centered and fully visible.
6. Run `npm run build:engine`; output is isolated in `dist-engine-lab/`.

## Safety boundary

The existing game continues to use its current HTML/CSS/JavaScript entry. Do not add the PixiJS lab to the production service-worker cache or replace the GitHub Pages entry until the renderer and migration adapters are verified.
