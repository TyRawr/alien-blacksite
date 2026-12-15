# BLACKSITE-PHYS-002: Static 3D room colliders

## Status

Complete

## Objective

Build Rapier geometry for the existing facility alongside the planar solver.
Follow the approved [PHYS-001](../completed/BLACKSITE-PHYS-001.md),
[collision audit](../completed/BLACKSITE-AUDIT-001.md), [ADR-002](../../decisions/ADR-002-CONSTRAINED-3D.md),
[architecture](../../ARCHITECTURE.md), [physics](../../systems/PHYSICS.md)
and [room specification](../../systems/PROCEDURAL_GENERATION.md).

## Acceptance criteria

- [x] Derive static floors, walls, cover and closed sockets from translated room data.
- [x] Verify continuous floor support and clearance across both open connections.
- [x] Mirror lockdown geometry and check immediate close and release without extra ticks.
- [x] Validate standalone previews, reset, repeated use and disposal.
- [x] Exercise real facility geometry in the browser probe and headless tests.
- [x] Preserve live collision authority and pass both builds and regressions.

## Scope

No player or enemy migration, damage changes, jumping, new dependencies
or second gameplay clock. Keep the experiment separate from the live game.

## Completion report

Added `src/physics/room-colliders.ts`, its Vitest suite and
`src/physics-probe/facility.ts`. Updated the browser entry and physics
HTML, extracted the shared lockdown geometry in `game-core/room.ts`
and reused it in `waves.ts`. Updated README, architecture, project status,
roadmap, physics and procedural generation notes and this ticket.

### Evidence

- 164 tests passed in 26 files. Nine new cases cover connected and
  standalone bounds, floor support, bidirectional capsule sweeps,
  controller motion, immediate gate queries, encounter timing, reset,
  rebuild and disposal. Both production builds and strict TypeScript
  passed. Vite reported the known chunk warnings. No lint script exists.
- Headless Chromium 141.0.7390.0 passed eight connected room checks and
  all 33 replay checks on development and production builds, initially
  and on three reruns each. The normal development game opened in Entry.
- An unfiltered query still sees inactive gates. The shared query mask
  is required. A single two-unit controller request at Final produced
  a 0.0135 upward correction. At 60 Hz, walking across each seam at
  5 units/s and sprinting back at 8 units/s kept vertical deviation
  below 0.001. Recheck longer sessions and diagonal crossings in PHYS-003.

### Human validation

Run `npm run dev` and open `/physics/`. Verify all eight facility and
33 replay checks pass again after **Run again**. At `/`, verify normal
doorway entry, lockdown, clearance and restart. This confirms existing
game behavior only. Rapier is still isolated. After approval, the next
recommended ticket is PHYS-003, player and enemy movement migration.

Human approval received after implementation review.
