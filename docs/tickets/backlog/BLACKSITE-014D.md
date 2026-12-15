# BLACKSITE-014D: Visual Readability Pass

## Status

Backlog — Phase 1A.5

## Objective

Validate and tune the combined lighting, atmosphere and flashlight so
players can read threats and routes at combat speed without losing the
facility's unsettling mood.

## Dependencies

- BLACKSITE-014A, BLACKSITE-014B and BLACKSITE-014C.
- Use the existing playable expedition as the baseline. Phase 1B
  revisions to the HUD and encounters can follow this review.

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

- [ ] Threats and routes remain recognizable inside and outside the beam.
- [ ] Pickups, barriers and extraction cannot be confused with scenery.
- [ ] HUD and results stay readable at wide and narrow viewport sizes.
- [ ] Repeated runs show no accumulating lights or obvious recurring stalls.
- [ ] Automated checks pass and the browser review records evidence and limitations.

## Automated Validation

Run existing scene, camera, HUD, combat and restart tests, strict type
checking and the production build. Check stable scene resource counts
across repeated resets. Headless checks cannot establish visual clarity.

## Human Validation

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

Pending implementation and human validation.
