# BLACKSITE-014D: Visual Readability Pass

## Status

Complete

## Objective

Validate and tune the combined lighting, atmosphere and flashlight so
players can read threats and routes at combat speed without losing the
facility's unsettling mood.

## Dependencies

- BLACKSITE-014A, BLACKSITE-014B and BLACKSITE-014C.
- Use the Phase 1A expedition with its revised HUD and encounters as the baseline.

## Relevant Documentation

- docs/ROADMAP.md
- docs/ARCHITECTURE.md
- docs/GAME_DESIGN.md
- docs/systems/COMBAT.md
- docs/systems/ENEMY_AI.md
- docs/systems/PROCEDURAL_GENERATION.md

## Requirements

- Review all three rooms under ambient light and direct flashlight
  illumination. Include the darkest corners and brightest accents.
- Check player and enemy silhouettes, aim direction, projectiles,
  hit flashes, attack windups, cover, open passages and lockdown gates.
- Check pickup shapes, extraction states, HUD contrast and results.
  Preserve shape, motion or text cues alongside color.
- Correct problems through existing light, material and contrast settings.
  Keep camera framing, gameplay timing, collision and combat rules intact.
- Compare frame pacing and resource counts with the earlier baseline
  at matching settings. Record browser, viewport, observations and
  unresolved issues for Phase 1B.

## Out of Scope

HUD redesign, gameplay rebalance, new effects, camera changes,
production artwork, a new benchmarking framework and networking.

## Acceptance Criteria

- [x] Threats and routes remain recognizable inside and outside the beam.
- [x] Pickups, barriers and extraction cannot be confused with scenery.
- [x] HUD and results stay readable at wide and narrow viewport sizes.
- [x] Repeated runs show no accumulating lights or obvious recurring stalls.
- [x] Automated checks pass and the browser review records evidence and limitations.

## Automated Validation

Run existing scene, camera, HUD, combat and restart tests, strict type
checking and the production build. Check stable scene resource counts
across repeated resets. Headless checks cannot establish visual clarity.

## Human Validation

The user approved the readability pass following the browser review and
short-screen results fix. No additional issues were reported.

1. Run `npm run dev`. Inspect Entry at 1280×720, 600×400 and 320×640.
   Compare the same positions with the flashlight directed toward and
   away from the subject.
2. Play both combat rooms. Track a windup outside the beam, dodge around
   cover, fire, reload and identify each gate transition and pickup type.
3. Compare locked and ready extraction, extract and restart. On another
   run, die and restart. Inspect both overlays and the restored lighting.
4. Compare screenshots and frame pacing with the baseline on the same
   device. Record any missed cues, glare, flicker or sustained slowdown.

## Completion Report

Kept the approved lighting and gameplay unchanged. At 600×400 the
results content needed 447 px in a 366 px dialog, hiding Restart below
the fold. Updated `src/hud.css` for heights up to 520 px. Both outcomes
now fit in 337 px at 600×400. Also updated combat notes, project status,
roadmap links and this ticket.

### Browser evidence

Used headless Chromium 141.0.7390.0 with ANGLE SwiftShader and 1× scaling.
Compared the pre-lighting build (9087504) and current build on the same
runner at 600×400 in stationary Entry. Sampled 60 animation frame intervals
after warmup. Counts are for the connected facility at spawn.

| Build | Lights | Meshes | Materials | Median | 95th percentile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before lighting | 1 | 37 | 16 | 16.7 ms | 16.8 ms |
| Current | 6 | 59 | 22 | 16.7 ms | 16.8 ms |

- Compared Entry screenshots. Cold strips, the player and the yellow
  aim indicator stood out against the darker floor. At 320×640 the
  stacked controls left the center clear, but the play area was small.
- In staged 1280×720 Combat views, turned the beam toward and away
  from cover. Unlit Crawlers were faint as intended. Gold windup,
  solid red gates and the cross, bolt and rounds retained distinct
  shapes. Final’s gray and mint extraction ring and chevrons remained
  distinct from the short orange wall lights.
- Used controlled enemy placement and health to clear all five waves,
  then triggered extraction with E. Also forced defeat. Checked both
  dialogs at 1280×720, 600×400 and 320×640 for horizontal and vertical
  overflow and button visibility. Both restarts restored 6 lights,
  59 meshes and 22 materials after view synchronization.
- All 150 Vitest tests in 24 files passed, including combat, camera,
  projectile, hit flash, HUD and repeated restart checks. Strict TypeScript
  and the production build passed with the existing chunk size warning.
  No lint script is configured. Temporary browser tooling was removed.

### Remaining validation

The short software-rendered sample does not measure sustained combat
on the target GPU. Human review above is still needed for moving cues,
especially dark Crawlers near cover, quick hit flashes and small-screen
combat. Record missed cues or sustained stalls for Phase 1B. After approval,
audit collision and movement before the proposed PHYS-001 proof of concept.
