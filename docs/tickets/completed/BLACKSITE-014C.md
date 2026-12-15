# BLACKSITE-014C: Player Flashlight

## Status

Complete

## Objective

Give the player a focused pool of light that follows aim and reveals
surface detail while the surrounding facility stays dim.

## Dependencies

- BLACKSITE-014B for the room lighting and accent pass.
- BLACKSITE-005 for the established aim direction.

## Relevant Documentation

- docs/ROADMAP.md
- docs/ARCHITECTURE.md
- docs/GAME_DESIGN.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md

## Requirements

- Add one always-on, renderer-owned flashlight to the player view.
  Follow the displayed player position and existing aim direction.
  Keep the last valid direction when the pointer leaves the viewport.
- Keep range, cone angle, falloff and intensity adjustable. Illuminate
  floor and cover without bleaching nearby threats or the aim indicator.
- Keep the beam aligned while strafing, sprinting, crossing rooms,
  resizing and aiming close to the player. Reuse the existing view update.
- Preserve the frozen view during pause, defeat and victory. Reset to
  the starting pose without allocating another light on restart.
- Read the represented player's pose without writing simulation state.
  The beam carries no gameplay visibility, detection or damage rules.

## Out of Scope

Toggle controls, batteries, Energy cost, stealth, sight restrictions,
shadow casting, physical beam occlusion, volumetric shafts and networking.

## Acceptance Criteria

- [x] A visible cone follows aim independently of movement direction.
- [x] The flashlight improves local contrast without hiding combat cues.
- [x] No added input, resource drain, AI response or projectile changes.
- [x] One light remains after repeated restarts. Tests, type checks and build pass.

## Automated Validation

Check beam position and direction for cardinal and diagonal aim, stationary
turns, room movement and reset. Verify stable light counts and unchanged
player state. Run aiming, movement, Energy and combat regressions.

## Human Validation

The user approved the flashlight and revised darker lighting after review.

1. Start `npm run dev`. Stand in Entry and sweep the pointer around
   the player, across the player and off the canvas. Check for jumps.
2. Strafe and sprint while aiming sideways. Cross a doorway and resize
   the window. Compare the lit area with the aim indicator.
3. Aim at close cover and a winding-up enemy. Confirm readable edges,
   normal firing and no extra Energy drain.
4. Switch tabs, resume and restart after defeat. Check beam stability,
   initial direction and absence of a second light.

## Completion Report

Attached one always-on spotlight to the displayed player. The beam
shares the indicator’s yaw, tilts down toward the floor and affects
only floors, walls and cover. The view reads the fresh player pose on
restart. No simulation or input changes were needed.

- Updated `src/main.ts`, `src/renderer/player.ts`, `src/renderer/scene.ts`,
  their integration and renderer tests (`main.test.ts`, `aim.test.ts`,
  `scene.test.ts`), this ticket, combat documentation, status and roadmap.
- All 150 tests in 24 files passed. Coverage includes cardinal and
  diagonal aim, resizing, doorway interpolation, unchanged player state,
  affected surfaces, frozen frames and light reuse on restart.
- Strict TypeScript and the Vite production build passed with the existing
  chunk size warning. No lint script is configured.
- The first two criteria await visual review. The light has no shadows
  or occlusion, so surfaces behind cover can also receive light.
- Next after approval is BLACKSITE-014D, Visual Readability Pass.

### Lighting revision after human review

The user liked the flashlight and room accents but found enemies too
visible. Reduced global fill from 0.32 to 0.15 and directional intensity
from 0.72 to 0.43. Dimmed the Crawler material and included live Crawlers
in the existing beam. This supersedes the initial surface list above.
Room accents and beam settings are unchanged. Gold windups and white hit
flashes remain independent of lighting.

Updated the player, scene and enemy renderers, main view wiring,
`src/renderer/enemies.test.ts`, combat notes and project status.
All 150 tests passed, including flashlight membership and cleanup.
Strict TypeScript and the production build passed with the existing
chunk warning. Compare enemies in and out of the beam in Combat and
confirm attack warnings and routes remain readable before approval.
