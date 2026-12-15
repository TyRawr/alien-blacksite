# BLACKSITE-014C: Player Flashlight

## Status

Backlog — Phase 1A.5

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

- [ ] A visible cone follows aim independently of movement direction.
- [ ] The flashlight improves local contrast without hiding combat cues.
- [ ] No added input, resource drain, AI response or projectile changes.
- [ ] One light remains after repeated restarts. Tests, type checks and build pass.

## Automated Validation

Check beam position and direction for cardinal and diagonal aim, stationary
turns, room movement and reset. Verify stable light counts and unchanged
player state. Run aiming, movement, Energy and combat regressions.

## Human Validation

1. Start `npm run dev`. Stand in Entry and sweep the pointer around
   the player, across the player and off the canvas. Check for jumps.
2. Strafe and sprint while aiming sideways. Cross a doorway and resize
   the window. Compare the lit area with the aim indicator.
3. Aim at close cover and a winding-up enemy. Confirm readable edges,
   normal firing and no extra Energy drain.
4. Switch tabs, resume and restart after defeat. Check beam stability,
   initial direction and absence of a second light.

## Completion Report

Pending implementation and human validation.
