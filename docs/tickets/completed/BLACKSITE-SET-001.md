# BLACKSITE-SET-001 — Basic settings menu

Status: Complete

Implement [Phase 3B](../../ROADMAP.md#phase-3b--basic-settings-menu) from preparation and pause. Preview audio, camera, HUD and flash changes immediately, reset defaults and preserve aiming and menu input isolation.

## Implementation and checks

Added the session settings dialog in index.html and src/settings.ts and settings.css. Integrated preparation and pause via main.ts and backpack-panel.ts. Updated combat-audio.ts, hud.css and renderer camera.ts and player.ts. Gameplay and VFX share a channel. Music and ambience have independent gain controls but no tracks. Follow smoothing takes effect on movement.

Strict TypeScript and Vite production build passed with a large chunk warning. All 43 tests passed across settings, main, combat-audio, input, hud, preparation-panel, renderer/aim and renderer/camera. Automated checks cover gain routing, reset, key isolation and aiming through zoom and resize. The user approved the settings menu on 2026-12-17.

## Human validation

1. Open Settings from preparation. Adjust master, gameplay and menu levels independently. Check mute and reset. Hold preview to inspect the HUD and zoom.
2. Deploy, press Escape and open Settings. Change each HUD scale, hints and crosshair. Check fit at different window sizes. Escape returns to pause. Resume and check for stray shots or movement.
3. Check aiming at each zoom, smoothing while moving and reduced damage flashes with enemy cues still readable. Confirm weapon, enemy and impact sounds follow Gameplay & VFX.
4. Verify settings survive restart and reset on page reload.
