# VFX-008 — Floor vent steam

**Status** Awaiting Human Validation

Show particle steam from selected floor grates without changing gameplay.

- src/renderer/deck.ts selects up to one unobstructed grate near each entrance, away from route tiles and objective pads. src/renderer/steam.ts adds a Babylon particle system with staggered pulses, rising wisps and a 48-particle cap per vent. Floor visibility controls emission. No damage or collision changes.
- 28 tests passed across renderer steam, scene and trails, including emission, rise, expiry, scene disposal and hidden floor visibility in steam.test.ts. Scoped strict TypeScript and git diff --check passed. Local server served steam.ts.
- Visual review pending. Start ?fixed=1 and watch the entry grate for several seconds. Check drift, fade, combat visibility and FPS. On seed 11 check hidden rooms for premature steam.
