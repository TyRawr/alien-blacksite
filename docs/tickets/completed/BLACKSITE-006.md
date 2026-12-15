# BLACKSITE-006: Projectile Firing

## Status

Complete

## Objective

Implement a basic automatic weapon and visible projectile
simulation.

## Dependencies

- BLACKSITE-005

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md

## Requirements

- Create a typed weapon definition.
- Create one basic assault rifle definition.
- Suggested initial weapon parameters:
  - Damage: 25
  - Fire rate: 600 rounds per minute
  - Projectile speed: 30 world units per second
  - Projectile lifetime: 1.5 seconds
- Make all balance values configurable.
- Left mouse button fires the weapon.
- Holding left mouse button supports automatic firing.
- Enforce weapon fire cooldown using simulation time.
- Spawn projectiles slightly ahead of the player.
- Use the player's current aim direction.
- Represent projectiles as game-core entities.
- Render projectiles using simple visible meshes.
- Move projectiles independently of player movement.
- Expire projectiles after their configured lifetime.
- Remove expired projectiles from simulation and rendering.
- Include a configurable safety cap on active projectiles.
- Use unlimited ammunition for this ticket.
- Advance projectile travel and lifetime on the shared fixed step.
- Clear firing input when browser focus is lost.

## Automated Tests

- Projectiles spawn with the expected position and direction.
- Projectile movement matches configured velocity.
- Fire rate does not exceed the configured maximum.
- Projectile lifetime is enforced.
- Expired projectiles are removed.
- Projectile speed is independent of rendering frame rate.
- Releasing fire input stops firing.

## Out of Scope

- Projectile collision with geometry
- Enemy damage
- Ammunition and reloading
- Multiple weapons
- Weapon attachments
- Recoil
- Production particle effects

## Acceptance Criteria

Checks reflect automated tests and code review.

- [x] Left click fires visible projectiles.
- [x] Holding left click produces sustained fire.
- [x] Projectiles travel in the intended aim direction.
- [x] Firing works while moving.
- [x] Fire rate is consistent.
- [x] Expired projectiles do not remain in memory or scene.
- [x] Tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-007.

1. Run `npm run dev`, open the printed URL and move toward the center with W.
2. Click once in several directions. Check for a pale cyan projectile
   traveling along the yellow indicator each time the cooldown is ready.
3. Hold left click, strafe with A and D and circle the cursor. Check that
   new shots follow aim while existing shots continue straight.
4. Hold fire continuously for at least 60 seconds. Watch for stuttering,
   accumulating meshes or a change in cadence. Release and verify that
   firing stops and remaining shots disappear within 1.5 seconds.
5. Hold fire, switch windows and release elsewhere. Return and confirm
   firing stays off. Repeat by moving the pointer outside the canvas.

## Completion Report

BLACKSITE-005 was approved. The existing fixed step drives automatic
fire, cooldown and independent projectile movement. The typed assault
rifle uses the suggested values, unlimited ammunition, a 0.8-unit spawn
offset and a configurable cap of 64. The renderer interpolates cyan
meshes and disposes them on expiry. No new dependencies.

### Files

- Added `projectiles.ts` and `projectiles.test.ts` in both
  `src/game-core/` and `src/renderer/`.
- Updated `src/game-core/player.ts`, `src/input.ts`, `src/input.test.ts`
  and `src/main.ts`.
- Updated architecture, combat and bullet-time notes, project status,
  roadmap and tickets BLACKSITE-005 and BLACKSITE-006.

### Automated validation

33 Vitest tests passed, including firing at 30, 60 and 144 render FPS,
short clicks, release, blur, cooldown, trajectory, lifetime and cap.
Babylon NullEngine simulated 60 seconds of held fire. The peak was 15
projectile meshes. After expiry no projectile meshes or geometry remained.
Strict TypeScript and Vite production build passed with the existing
chunk size warning. No lint script is configured.

### Limitations and next ticket

The automated check does not measure browser performance. Collision,
damage application, reloads and bullet time remain outside scope.
The user approved proceeding to BLACKSITE-007.
