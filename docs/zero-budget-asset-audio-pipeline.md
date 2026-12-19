# Zero-budget asset and audio pipeline

## Goals

- Keep recurring software and runtime service costs at zero.
- Keep all deployed runtime dependencies version-pinned and locally hosted.
- Preserve source files and licenses for every third-party asset.
- Never bundle assets with unclear redistribution or web-embedding rights.

## Free authoring tools

| Work | Preferred tool | Output |
|---|---|---|
| Raster art / cutouts | Krita or GIMP | PNG, layered source |
| Vector ornaments | Inkscape | SVG |
| UI layout | Penpot | SVG/PNG handoff and measurements |
| Audio editing | Audacity | OGG/MP3/WAV |
| Image optimization | Squoosh | WebP/optimized PNG |
| Sprite atlas | FreeTexPacker | atlas JSON + PNG |
| Optional 3D | Blender | PNG sequence / WebM |
| Optional font subset | Fontmin | WOFF2 |

## Asset rules

1. Keep editable source art outside generated atlases.
2. Use transparent PNG for line art, frame corners and assets where lossless alpha edges matter.
3. Use WebP for photographic/background textures after visual comparison.
4. Never flatten changing text, currency, level labels, accessibility labels or interactive controls into images.
5. Use 9-slice for scalable panels; keep ornate corners and jewel details out of stretch regions.
6. Every third-party asset must have a source URL, author, license name and any required attribution recorded in an adjacent LICENSES.md.
7. Avoid hotlinked production assets. Copy permitted files into the repository and precache only essential small app-shell files.

## Audio rules

- Keep music, UI sounds, battle sounds and voice on separate logical buses.
- Respect browser user-gesture audio policies; do not autoplay audible music before user interaction.
- Provide independent music and effects volume controls and a mute option.
- Fade between tracks; stop or pause page-specific audio when leaving its scene.
- Avoid stacking unlimited copies of the same short UI sound.
- Preserve existing music assets and playback behavior during migration.
- Howler.js is a candidate runtime library, not yet installed. Vendor a pinned release locally only after license review and a smoke test.

## Runtime integration gates

- PixiJS and Howler.js must be pinned to exact versions and served locally; no runtime CDN.
- Check package/library licenses before adding vendor files.
- Check mobile memory, GPU texture size and DPR caps.
- Lazy-load noncritical scenes and dispose textures/audio handles when scenes are left.
- Keep HTML text, forms, buttons, focus order and accessibility outside the Canvas.

## First implementation order

1. Verify the responsive Canvas host and DOM stacking.
2. Add the locally hosted PixiJS runtime and a minimal empty stage.
3. Render one non-interactive decorative background layer behind the existing DOM.
4. Replace only one small visual component after screenshot comparison.
5. Add audio management separately, preserving existing BGM behavior.
6. Extend to other pages only after mobile and browser E2E pass.