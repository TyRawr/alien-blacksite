# BLACKSITE-005: Mouse Aiming

## Status

Approved

## Objective

Allow the player to aim toward the mouse independently
of movement direction.

## Dependencies

- BLACKSITE-004

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md

## Requirements

- Convert mouse screen coordinates into a world-space point
  on the horizontal gameplay plane.
- Use camera ray projection and plane intersection.
- Calculate a normalized horizontal aim direction from
  the player's position to the target point.
- Store aim direction in the game-core player state.
- Keep Babylon.js ray projection in the renderer or
  appropriate input adapter.
- Render a visible directional indicator or primitive
  weapon attached to the player.
- Rotate the indicator toward the aim direction.
- Allow aiming while moving in any direction.
- Preserve the last valid aim direction if the target
  direction is undefined or too close to the player.
- Handle browser resizing and camera movement correctly.
- Handle the pointer leaving the game canvas gracefully.

## Automated Tests

- Aim direction is normalized.
- Aim direction points toward the target position.
- Near-zero target distance does not produce invalid values.
- Movement direction does not overwrite aim direction.

## Out of Scope

- Weapon firing
- Projectiles
- Recoil
- Aim assistance
- Advanced weapon animation

## Acceptance Criteria

Checks reflect automated validation and code review.

- [x] Player indicator points toward the mouse.
- [x] Player can move backward while aiming forward.
- [x] Player can strafe while maintaining aim.
- [x] Aiming remains accurate while the camera follows.
- [x] No invalid rotation or numerical state occurs.
- [x] Tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-006.

1. Run `npm run dev`, open the printed URL and move W toward the center.
2. Circle the cursor around the teal capsule. Check that the yellow
   indicator follows it through a full rotation.
3. Aim above the player and hold S, then A and D. Keep the cursor still
   as the camera follows and check that movement never overrides aim.
4. Track the base of an obstacle while moving. Aim at all four canvas
   corners in landscape and portrait, including the bottom edge.
5. Move the cursor to the player's feet, then outside the canvas.
   Check that aim holds steady and resumes on re-entry.

## Completion Report

BLACKSITE-004 was approved. The input adapter tracks the pointer.
The renderer projects a camera ray onto the floor after camera follow
each frame and displays an attached yellow cone. Player state holds
a normalized direction independent of movement. No new dependencies.

### Files

- Added `src/renderer/aim.ts` and `src/renderer/aim.test.ts`.
- Updated `src/main.ts`, `src/input.ts`, `src/input.test.ts`,
  `src/game-core/player.ts`, `src/game-core/player.test.ts`,
  `src/renderer/player.ts` and `src/renderer/scene.test.ts`.
- Updated architecture, combat notes, project status, roadmap and
  tickets BLACKSITE-004 and BLACKSITE-005.

### Automated validation

All 26 Vitest tests passed. Tests cover normalization, invalid targets,
movement independence, pointer loss and indicator orientation. Babylon
NullEngine tests check center and corner projections during camera
motion in both orientations at double render resolution. The initial
portrait test exposed rays starting below the floor. Moving their origin
back along the same line fixed the missed intersections.
Strict TypeScript and Vite production build passed with the existing
chunk size warning. No lint script is configured.

### Limitations and next ticket

Aim targets the floor plane even over raised obstacles. Firing is outside
scope. The user approved proceeding to BLACKSITE-006.
