# BLACKSITE-014B: Environmental Atmosphere Pass

## Status

Backlog — Phase 1A.5

## Objective

Make the facility feel abandoned and hazardous using restrained visual
details on the existing graybox geometry.

## Dependencies

- BLACKSITE-014A for the common lighting baseline.

## Relevant Documentation

- docs/ROADMAP.md
- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/systems/PROCEDURAL_GENERATION.md
- docs/systems/COMBAT.md

## Requirements

- Give each room a distinct visual cue within the same palette. Suggested
  starting points are cold service strips in Entry, failing work lights
  in Combat and a sparse emergency glow around the perimeter of Final.
- Use a small number of localized light pools or emissive accents.
  Prefer existing materials and simple primitives. Keep dark areas
  away from critical traversal and combat cues.
- Place accents relative to room origins. They must stay aligned in
  isolated previews and the connected facility, including after restart.
- Keep decorative details separate from real gates, pickups and the
  extraction marker. Avoid rapid flicker, strobes and forced blackouts.
- Keep effects visual only. Preserve gameplay randomness and room data.

## Out of Scope

Audio, scripted scares, new rooms, interactive props, hazards, dense
fog, volumetric effects, final art assets and networking.

## Acceptance Criteria

- [ ] Entry, Combat and Final each have a recognizable atmospheric cue.
- [ ] Accents leave paths, enemy warnings and interactive objects readable.
- [ ] No decoration changes collisions, navigation or encounter behavior.
- [ ] Tests, type checks and build pass with stable resources on restart.

## Automated Validation

Check placement under translated room origins and repeated scene updates.
Run existing facility, collision and encounter tests and the production build.

## Human Validation

1. Run `npm run dev`. Inspect `?room=entry`, `?room=combat` and
   `?room=final`, then open the default connected facility.
2. Compare accent placement in both layouts. Walk along walls and around
   cover. Note any decoration that looks collectible or blocks a route.
3. Observe lockdown, a pickup and extraction. Confirm their state changes
   remain distinct from decoration. Restart and check for duplicated effects.

## Completion Report

Pending implementation and human validation.
