# BLACKSITE-004: Player Movement

## Status

Approved

## Objective

Introduce a controllable player entity with responsive
keyboard-based movement on the horizontal gameplay plane.

## Dependencies

- BLACKSITE-003

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md

## Requirements

- Create a typed player entity in the game-core layer.
- Represent player position independently of rendered meshes.
- Spawn the player at the designated room spawn position.
- Render the player using a recognizable primitive mesh.
- Implement WASD keyboard input.
- Movement must be camera-relative:
  - W moves toward the top of the screen.
  - S moves toward the bottom.
  - A moves toward the left.
  - D moves toward the right.
- Constrain movement to the X/Z plane.
- Normalize diagonal movement to prevent speed bonuses.
- Make movement speed configurable.
- Suggested initial movement speed: 5 world units per second.
- Establish a basic fixed-timestep simulation loop if one
  does not already exist.
- Keep rendering independent from simulation updates.
- Prevent stuck movement inputs after browser focus loss.
- Implement smooth camera tracking of the player.
- Preserve the camera's fixed orientation.
- Do not implement wall collision in this ticket.

## Automated Tests

- Cardinal movement produces the expected displacement.
- Diagonal movement has the same speed as cardinal movement.
- Equivalent simulation time produces equivalent displacement.
- No movement occurs without movement input.
- Camera-relative input resolves to the expected world direction.

## Out of Scope

- Mouse aiming
- Weapon firing
- Dodge or dash
- Wall collision
- Character animation
- Health

## Acceptance Criteria

Checks reflect automated validation and code review.

- [x] Player spawns at the designated location.
- [x] WASD controls work relative to screen orientation.
- [x] Diagonal movement is normalized.
- [x] Movement speed is independent of rendering frame rate.
- [x] Camera follows the player without rotating.
- [x] Player movement stops after browser focus loss.
- [x] Tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-005.

1. Run `npm run dev`, open the printed URL and locate the teal capsule
   near the closest corner of the room.
2. Hold W for about two seconds to approach the center. Tap A, S and D.
   Check left, down and right movement relative to the floor.
3. Alternate W and W+D. Check for consistent world speed, responsive
   stops and smooth tracking with no rotation or noticeable jitter.
4. Hold W, switch windows, release W elsewhere and return. Confirm the
   player stays still until a fresh press.
5. Resize while moving and verify proportions. Crossing walls and
   obstacles is expected until BLACKSITE-007. Reload to reset.

## Completion Report

BLACKSITE-003 was approved. The player copies its room spawn and moves
on XZ at a configurable 5 units per second. A 60 Hz fixed step separates
movement from rendering. The capsule interpolates between steps and
the existing camera follows using a smoothed target. No new dependencies.

### Files

- Created `src/game-core/player.ts`, `src/game-core/player.test.ts`,
  `src/input.ts`, `src/input.test.ts` and `src/renderer/player.ts`.
- Updated `src/main.ts`, `src/renderer/scene.ts`, `src/renderer/scene.test.ts`
  and `src/renderer/camera.test.ts`.
- Updated architecture, combat notes, project status, roadmap and
  tickets BLACKSITE-003 and BLACKSITE-004.

### Automated validation

All 22 Vitest tests passed. Coverage includes idle, cardinal and diagonal
movement, four frame rates, fixed steps, screen projection, simulated blur,
spawn placement, interpolation and camera pose. Strict TypeScript and
Vite production build passed with the existing bundle size warning.
No lint script is configured.

### Limitations and next ticket

Camera tracking can move room edges offscreen. No collision or aiming
is implemented. The user approved proceeding to BLACKSITE-005.
