# BLACKSITE-014B: Environmental Atmosphere Pass

## Status

Complete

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

- [x] Entry, Combat and Final each have a recognizable atmospheric cue.
- [x] Accents leave paths, enemy warnings and interactive objects readable.
- [x] No decoration changes collisions, navigation or encounter behavior.
- [x] Tests, type checks and build pass with stable resources on restart.

## Automated Validation

Check placement under translated room origins and repeated scene updates.
Run existing facility, collision and encounter tests and the production build.

## Human Validation

The user reviewed the room accents and approved the atmosphere pass.

1. Run `npm run dev`. Inspect `?room=entry`, `?room=combat` and
   `?room=final`, then open the default connected facility.
2. Compare accent placement in both layouts. Walk along walls and around
   cover. Note any decoration that looks collectible or blocks a route.
3. Observe lockdown, a pickup and extraction. Confirm their state changes
   remain distinct from decoration. Restart and check for duplicated effects.

## Completion Report

Added static wall fixtures and a localized floor light to each room.
Entry uses cool service strips, Combat has unevenly lit work lights and
Final has short emergency strips. Unlit segments stay dark without flicker.
The renderer uses no gameplay randomness or new dependencies.

- Added `src/renderer/atmosphere.ts`. Updated `src/renderer/scene.ts`,
  `src/renderer/scene.test.ts`, this ticket, project status, roadmap links
  and the fixed facility notes in `docs/systems/PROCEDURAL_GENERATION.md`.
- All 149 tests in 24 files passed. Tests compare previews with connected
  rooms, check floor-only lighting and unchanged room data, and verify
  stable resources across gate updates, extraction changes and restarts.
- Strict TypeScript and Vite production build passed with the existing
  chunk size warning. No lint script is configured.
- The user accepted the visual criteria above. Headless
  checks cannot assess mood or visual confusion with gameplay signals.
- Next after approval is BLACKSITE-014C, Player Flashlight.
