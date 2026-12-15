# BLACKSITE-014A: Lighting Foundation Pass

## Status

Backlog — Phase 1A.5

## Objective

Establish a dim, cold industrial lighting baseline that gives the
three existing rooms depth while keeping the player and routes visible.

## Dependencies

- BLACKSITE-014 for the revised movement baseline.
- BLACKSITE-002 and BLACKSITE-003 for the camera and graybox scene.

## Relevant Documentation

- docs/ROADMAP.md
- docs/ARCHITECTURE.md
- docs/GAME_DESIGN.md
- docs/systems/PROCEDURAL_GENERATION.md

## Requirements

- Tune the existing Babylon.js scene lighting and materials. Keep a
  low ambient floor and directional contrast between surfaces.
- Group adjustable light colors and intensities in the renderer.
  Use the existing scene, camera, room transforms and render loop.
- Keep floors, wall faces, cover edges and openings distinguishable
  without a flashlight. Avoid abrupt brightness jumps at doorways.
- Reuse scene resources across restarts. Preserve camera framing,
  collision geometry, simulation timing and input.

## Out of Scope

Room decoration, flashlight, dynamic shadow systems, new rendering
dependencies, simulation changes and networking.

## Acceptance Criteria

- [ ] All three rooms share a coherent baseline with visible surface depth.
- [ ] The player, cover and both connecting passages remain identifiable.
- [ ] Crossing doors and restarting cause no lighting pop or duplicate lights.
- [ ] Relevant tests, strict type checking and production build pass.

## Automated Validation

Use the existing headless scene tests to check light configuration,
stable resource counts after reset and unchanged camera and room bounds.
Run the full suite and build. Reserve mood judgments for browser review.

## Human Validation

1. Run `npm run dev`. Compare the same Entry camera position before
   and after the change at the same viewport size and display brightness.
2. Walk and sprint past cover and through both connections after clearing
   encounters. Check floor edges, silhouettes and exposure at each door.
3. Restart after defeat and compare Entry against the first view. Record
   any black surfaces, washed-out areas or noticeable frame stutter.

## Completion Report

Pending implementation and human validation.
