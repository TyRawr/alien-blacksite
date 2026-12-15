# BLACKSITE-013: Validate the Shared Fixed-Timestep Simulation

## Status

Complete

The original build was approved. The [roadmap](../../ROADMAP.md) supersedes the reports’ next steps. Phase 1A continues with BLACKSITE-015 before lighting.

## Objective

Validate and retain the existing 60 Hz accumulator. Move gameplay to
one shared interval and retire per-system clock controls.

## Dependencies

- BLACKSITE-004
- BLACKSITE-006
- BLACKSITE-009
- BLACKSITE-010
- BLACKSITE-011
- BLACKSITE-012

## Relevant Documentation

- AGENTS.md
- docs/ARCHITECTURE.md
- docs/systems/ENERGY.md
- docs/systems/COMBAT.md
- docs/systems/ENEMY_AI.md
- docs/decisions/ADR-001-shared-simulation-clock.md

## Requirements

- Audit the loop, current consumers and tests. Preserve the single 60 Hz
  accumulator, previous positions, fractional remainder and interpolation.
- Pass one 1/60-second interval to each active gameplay system. Eliminate
  per-system multipliers, the Shift slowdown and the developer clock API.
  Keep the intermediate build functional before sprint is introduced.
- Advance player and enemy movement, AI, attacks, cooldowns, reloads,
  projectile movement and expiry, wave delays, resource timers, feedback
  and statistics from that step. Future hazards use the same interval.
- Keep input, aiming and rendering responsive. Retain swept collision,
  normal movement speeds, combat ordering and timer progress.
- Preserve the six-tick browser frame cap, blur and hidden-tab pause,
  input clearing and first-resumed-frame delta discard. No ticks while
  paused, defeated or victorious. Restart clears timers and remainder.

## Implementation Guidance

Reuse existing modules. Replace tests that freeze individual systems
with controlled fixtures or bounded tick sequences. Keep gameplay off
browser timers and avoid secondary loops. Coordinate HUD and result
bindings when removing the old control. Keep the test suite runnable.

## Automated Tests

- Compare equal tick counts batched at 30, 60 and 120 render frames/s.
  Check normalized movement, collision, camera interpolation and AI.
- Verify fire intervals, 1.8 s reloads, windup, recovery, projectile
  distance and expiry, wave countdown and elapsed time at normal rates.
- Verify short frames accumulate, capped frames never exceed six ticks in
  the browser, focus resumes without catch-up and terminal states freeze.
- Verify restart clears fractional time and no runtime clock override remains.

## Out of Scope

Sprint, new enemy archetypes, multiplayer and network infrastructure.

## Acceptance Criteria

Checks reflect automated coverage and code review only.

- [x] All gameplay uses one fixed step with existing collision and combat order.
- [x] Input, aim and rendering remain responsive across frame rates.
- [x] Pause, terminal states, focus transitions and restart pass timing tests.
- [x] No individual clock overrides or secondary simulation loops remain.
- [x] Architecture, migrated tests, type check and production build pass review.

## Human Validation

The user confirmed successful validation of the revised implementation.

1. Run `npm run dev`. Walk into Combat, aim and fire against cover and
   moving enemies. Compare movement and collisions at two frame rates.
2. Check a 1.8 s reload, 0.4 s windup, 0.8 s recovery and two-second
   wave delay. Shift must leave those timings unchanged.
3. Switch tabs mid-reload. Verify no jump on return or stuck input.
4. Check defeat and victory stay frozen across focus changes. Restart
   and verify normal movement, firing, aiming and fresh timers.

## Revision report

Kept one accumulator and replaced per-system clocks with one fixed
interval. Removed the developer override. Preserved frame interpolation,
pause, focus handling, restart and combat order. Tests cover 30/60/120
frame batching, projectile and attack timing, cooldowns and wave delays.

Core changes under `src/game-core/` include time, player, encounter,
projectiles and pursuit. Updated their relevant tests, template, facility
and wave fixtures, plus `src/main.ts` and its integration test.

Updated architecture, game design status, ADR-001, Energy, Combat,
roadmap, project status and both revised tickets. The combined revision
passed `npm test` (147 tests in 24 files), `node_modules/.bin/tsc --noEmit`
and `npm run build`. No lint script is configured. The existing Vite
chunk-size warning remains. Browser checks above are pending.
Next after approval of both revisions is BLACKSITE-014A.

The following completion report is historical.

## Completion Report

All implementation dependencies are present. BLACKSITE-010 still
awaits its separate human review. The existing accumulator now creates
one typed context per tick. Reload and cooldown are independent, as are
movement and behavior. The browser pauses gameplay on focus loss and
caps catch-up at six ticks. Rendering and aiming remain frame-driven.

### Files

- Added `src/game-core/time.ts` and `src/game-core/time.test.ts`.
- Updated game-core player, encounter, pursuit, projectiles and projectile
  tests, plus `src/main.ts` and `src/main.test.ts`.
- Updated architecture, bullet time, combat, enemy AI, project status,
  roadmap and tickets BLACKSITE-012 and BLACKSITE-013.

### Automated validation

86 tests across 17 files passed, including independent scale checks,
movement and projectile collision, pause, defeat, restart and simulated
60-second tab gaps. Strict TypeScript and the Vite production build passed
with the known chunk warning. A scan of dist found no development helper.
No lint script is configured.

### Limitations and next ticket

Slow frames beyond 100 ms discard excess elapsed time. Enemy projectiles
and hazards have reserved time domains only. Player-facing bullet time
and Chronal Energy remain deferred to BLACKSITE-014 after approval.
The user approved the simulation time domains.
