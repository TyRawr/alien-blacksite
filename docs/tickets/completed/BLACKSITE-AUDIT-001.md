# BLACKSITE-AUDIT-001: Collision and movement audit

## Status

Complete

## Objective

Complete the pre-migration audit specified by ADR-002 after approved
BLACKSITE-014D. Identify current collision authority, migration risks
and test cases for PHYS-001. Keep gameplay and dependencies unchanged.

## Acceptance criteria

- [x] Trace geometry, movement, queries and lifecycle dependencies.
- [x] Verify current dimensions and identify 3D compatibility risks.
- [x] Recommend proof-of-concept checks and document open decisions.
- [x] Run the regression suite, type check and production build.

## Current scope

After the audit the user requested a height adjustment for grounded
shots. The [revision below](#grounded-height-revision) supersedes the
original rendered heights. Jumping remains deferred.

## Findings at c107a28

The current game resolves movement and hits in XZ. Babylon.js displays
height but never decides collisions. Keep that implementation authoritative
during the isolated PHYS-001 experiment. See [ADR-002](../../decisions/ADR-002-CONSTRAINED-3D.md)
and [physics](../../systems/PHYSICS.md).

### Two conflicts to resolve before migration

1. **Grounded combat.** A Babylon.js NullEngine check in connected Combat
   measured an ordinary Crawler from Y = 0 to 0.60 and the projectile
   streak from 0.81 to 0.99 (center 0.90). A horizontal query at the
   current visual height would miss a matching Crawler collider.
   A ground-resting sphere of radius 0.4 would also stop at 0.80.
   The gold windup scales the mesh only. Basing hits on that mesh would
   make target size change during an attack. Test a stable hurtbox and
   a consistent visible muzzle height together. Choose dimensions after
   checking the smallest target and cover from the gameplay camera.
2. **Facility containment.** The same check measured a wall and a closed
   barrier at 0.60 high and cover at 1.50. All three templates use
   0.60 perimeter height. Shots would clear those barriers, as could
   the provisional 1.27-unit jump. Distinguish the camera cutaway from
   the full blocking boundary. Verify closed doors and exterior walls
   block travel, vaults and projectiles, while open sockets stay clear.
   Give players a visible cue for the effective barrier. Do not extend
   every cover block to boundary height.

These are risks of copying visible dimensions into 3D. Current planar
hits ignore height. No new collision dimensions have been approved.

### Collision ownership and regression checks

Paths below refer to `src/game-core/` unless otherwise indicated.

| Area | Current behavior | What to verify during migration |
| --- | --- | --- |
| Geometry | `room.ts` translates local XZ points once. `collision.ts` combines perimeter segments and obstacles. `renderer/scene.ts` draws boxes centered at half height. | Use world coordinates once. Add a supporting floor with top Y = 0. Check the seams at (8, 0) and (28, −4) for gaps and unintended steps. Keep decorative geometry out of queries. |
| Movement | `player.ts` normalizes input and calls `slideCircle` in X then Z order. The player radius is 0.45. The visible capsule is 1.8 high, centered at 0.9. | Compare straight, diagonal, corner and sliding paths at 5 and 8 units/s. Measure controller clearance and drift. Keep a single resolved pose and interpolate only in the renderer. |
| Energy | `player.ts` checks XZ displacement above 1e-10 after collision. `energy.ts` and expedition statistics use the resulting sprint tick. | A pressed but blocked player must not drain Energy. Test tiny contact corrections and vertical settling separately from intentional ground travel. Sliding counts. |
| Navigation | `navigation.ts` builds a 0.5-unit grid with all sockets sealed for enemies. `pursuit.ts` adds separation and slides against those solids. | Keep ground routing initially. Distinguish room confinement from actual closed gates. Avoid introducing body blocking between player and enemies. Check door approaches and unreachable platforms. |
| Room transitions | `facility.ts` retains the previous room on a shared edge. `waves.ts` waits for both previous and current player circles to clear gates, then appends temporary blocks to shared solids. | Activate blockers before same-tick shots. Remove only the owning gates on clear. Preserve retreat before lockdown and block bypass at height. Check restart for stale handles. |
| Spawns and validation | `validate-room.ts` and `waves.ts` depend on planar clearance, routes and occupancy. | Keep layout validation renderer-independent. Verify space for the whole body, support beneath it and delayed spawns when slots are occupied. |
| Ranged hits | `projectiles.ts` checks the 0.8 spawn segment and each 0.5-unit travel step. `firstHit` and `circleEntry` return fractions. Walls win exact ties. | Sweep from the real muzzle and check the path to it. Preserve nearest-hit order across rooms and thin cover. Test high-speed motion and overlapping starts. Keep aim horizontal and validate the replacement for the fixed Y = 0 pointer plane. |
| Melee and damage | `attacks.ts` checks XZ reach and obstruction at windup and resolution. `encounter.ts` resolves shots first. | Check vertical separation and walls. Preserve lethal interruption, recovery on misses and damage before pickups. Keep combat rules in TypeScript. |
| Pickups and extraction | `loot.ts` uses planar distance and obstruction. `encounter.ts` checks destination, clearance of mandatory encounters, proximity and explicit extraction input. | Prevent collection or extraction through floors. Preserve caps, lockout and once-only rewards. Freeze terminal states and rebuild mutable state on restart. |

Do not remove the shared planar helpers when only player motion has
migrated. Navigation, template validation, spawn checks, loot and combat
still call them. Revisit each consumer before PHYS-010 cleanup.

### Recommended PHYS-001 experiment

- Verify the proposed JavaScript/WASM package, license, initialization,
  production packaging and headless startup. Record build size and
  startup cost against this revision.
- Use one isolated flat test scene with a floor seam, corner, thin cover,
  opening, removable gate and stationary target. Drive it from the shared
  60 Hz step, without a second timer or live gameplay integration.
- Replay identical inputs at 30, 60 and 120 render frames/s. Record
  displacement, wall slide, blocked sprint, query ordering and any
  controller offset. Test grounded horizontal hits, a clear miss above
  the target and a blocked gate at the same muzzle height.
- Pause, resume and repeatedly rebuild and dispose the test world.
  Check entity counts and stale contacts. Report differences and recommend
  adoption, further investigation or rejection before scheduling PHYS-002.

## Completion report

Reviewed source and measured geometry without changing gameplay, installing
Rapier or introducing a second collision system. Added this ticket and
updated project status, roadmap and the physics specification. All 150
tests in 24 files passed. Strict TypeScript and the Vite production build
passed with the existing large-chunk warning. No lint script is configured.
The geometry check used Babylon.js 9.40.0 headlessly. It establishes
rendered bounds only. Rapier compatibility and performance remain untested.

## Human validation

Review the two height conflicts and the proposed PHYS-001 scope.
Confirm whether to proceed with the isolated experiment. Approval of
this audit does not select final collider dimensions or authorize the
remaining migration.

## Grounded height revision

Raised the Crawler model and perimeter walls, including closed sockets
and lockdown barriers, from 0.60 to 1.20 units. This gives 0.21 units
of clearance above the visible shot's upper edge while keeping the
resting Crawler shorter than the 1.80-unit player. The 0.40 Crawler
radius, wall footprints, 1.50 cover and shot height are unchanged.
The model remains grounded during windup. Wall fixtures follow the
raised surfaces.

Updated `src/game-core/enemies.ts`, `room.ts`, `templates.ts`,
`src/renderer/enemies.ts`, `enemies.test.ts`, `projectiles.test.ts`,
the handoff, roadmap, physics, enemy and room notes and this ticket.
The new headless test checks a horizontal ray against the resting mesh,
damage from the simulated shot and wall and gate bounds above the streak.
All 151 tests in 24 files, strict TypeScript and the production build
passed. Vite retains the existing chunk warning. No lint script is configured.

The user approved the audit and revised Crawler, wall and gate heights
and authorized PHYS-001. Collision remains planar. Jump containment
and gameplay migration remain deferred.
