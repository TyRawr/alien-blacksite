# VFX-004 — Flashlight occlusion
Status: Awaiting Human Validation

Use a live, softly filtered 512×512 shadow map to block the flashlight
behind generated walls, furniture, terrain and closed gates.

The renderer builds caster and receiver lists from each generated floor.
The player spotlight uses filtered shadows and culls blockers outside
its cone. Lockdown barriers update the list. Enemy parts receive shadows.
Changed renderer scene.ts, player.ts, shadow.ts, enemies.ts, aim.test.ts,
enemies.test.ts and systems/COMBAT.md.

45 focused tests, TypeScript, production build and whitespace checks passed.
Vite warned about large bundles. Headless tests verify caster selection,
floor changes and barrier removal. GPU appearance and timing remain unverified.

Sweep the beam past a corner and a bench, through a doorway and across a
lockdown barrier before and after release. Check for light leaks, shadow
artifacts and frame drops on both floors.

Enemy casting revision in main.ts, settings.ts, renderer/enemies.ts and
renderer/scene.ts adds a session toggle, enabled by default. Updated
settings and enemy tests and COMBAT.md. All 46 focused tests, TypeScript
and whitespace checks passed. Compare both settings during a crowded wave
and verify that walls remain opaque to the flashlight in both modes.
GPU performance and visual quality remain unverified.
