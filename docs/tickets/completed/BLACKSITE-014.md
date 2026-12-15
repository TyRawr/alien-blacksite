# BLACKSITE-014: Energy and Sprinting

## Status

Complete

The original build was approved. The [roadmap](../../ROADMAP.md) supersedes the reports’ next steps. Phase 1A continues with BLACKSITE-015 before lighting.

## Objective

Implement configurable Energy and hold-to-sprint movement on the
shared fixed step established by BLACKSITE-013.

## Dependencies

- BLACKSITE-013

## Relevant Documentation

- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/systems/ENERGY.md
- docs/systems/COMBAT.md
- docs/systems/ENEMY_AI.md
- docs/decisions/ADR-001-shared-simulation-clock.md

## Requirements

- Use the typed configuration and state rules in docs/systems/ENERGY.md.
  Default to 100 maximum and starting Energy, 1.6× speed, 20/s drain,
  15/s regeneration, 1.5 s recovery delay and 10 minimum to start.
  All six values must be configurable.
- Hold either Shift key while moving to sprint. No drain when stationary.
  Stop on release, cessation of movement or depletion. After depletion
  require release and a fresh press even after regeneration or a pickup.
- Clamp Energy to its configured bounds. Use active fixed ticks only.
  Regenerate after the delay without simultaneous drain.
- Keep normalized movement, wall sliding and swept collision correct.
  Sprint affects neither aim, firing, reloads, projectiles, enemies,
  environmental timers nor active cooldowns.
- Expose current Energy and sprint status for visible feedback.
  Clear sprint state and input on pause, focus loss, death, victory
  and restart. Freeze resources outside Playing. Restart at full Energy.

## Implementation Guidance

Apply the multiplier to movement speed only. Use actual displacement
after collision for drain and duration. Reuse the input adapter, player,
collision solver, simulation clock and reset lifecycle.

## Automated Tests

- Test custom balance values, both Shift keys, opposing keys, idle Shift,
  activation at 10 and rejection below 10. Continue below 10 until empty.
- Verify 8 units/s in open space, diagonal normalization, wall sliding,
  blocked movement, corners and closed gates without penetration.
- Check five seconds to empty, release and re-press after depletion,
  no drain at rest, 90 ticks before recovery, 15/s regeneration and caps.
- Compare combat, projectile and wave timing with and without sprint.
- Check pause, focus, defeat, victory, held input and full restart.

## Out of Scope

Equipment modifiers, skill trees, direct Energy rewards for kills,
advanced visual effects and multiplayer.

## Acceptance Criteria

Checks reflect automated coverage and code review only.

- [x] Configurable Energy and Shift sprint obey the activation and recovery rules.
- [x] Movement and collision remain correct with no change to other systems.
- [x] Energy and sprint feedback match actual movement.
- [x] No stuck sprint or resource change while paused or defeated.
- [x] Restart restores full Energy and normal speed.
- [x] Automated tests, type checking and production build pass.

## Human Validation

The user confirmed successful validation of the revised implementation.

1. Run `npm run dev`. Verify 100 Energy. Hold Shift at rest and then
   move. Compare walking and sprinting, including diagonal movement.
2. Sprint along walls and through doors. Push into a wall and check for
   no drain while blocked. Release Shift and verify walking speed.
3. Keep moving until empty. Keep Shift held through regeneration.
   Verify the 1.5 s delay, recovery and required release and fresh press.
4. Sprint while aiming, firing, reloading and dodging attacks. Confirm
   normal timing. Switch tabs mid-sprint and confirm safe resume.
5. Die while sprinting and restart. Verify full Energy and fresh input.

## Revision report

Replaced the old Shift action with configurable movement-only sprint.
Drain and duration use movement after collision, including the last tick
before depletion. Door barriers check both interpolation endpoints.
Pickup gains preserve the release lock. Tests cover exhaustion, recharge,
collision, combat timing, resources, UI, focus handling and restart.

Replaced the old ability module and tests with `src/game-core/energy.ts`
and `energy.test.ts`. Updated player, encounter, loot, waves, related
tests, `src/main.ts`, `src/hud.ts`, their tests and `index.html`.
The existing dual-Shift input adapter remains in use.

Updated architecture, game design status, ADR-001, Energy, Combat,
roadmap, project status and both revised tickets. The combined revision
passed `npm test` (147 tests in 24 files), `node_modules/.bin/tsc --noEmit`
and `npm run build`. No lint script is configured. The existing Vite
chunk-size warning remains. Browser checks above are pending.
Next after approval of both revisions is BLACKSITE-014A.

The following completion report is historical.

## Completion Report

BLACKSITE-013 was approved. The encounter uses the existing 60 Hz loop
and unscaled seconds for energy accounting. Both Shift keys share one
hold. The debug output shows energy and a cyan edge glow marks activation.
No new dependencies or independent timers were added.

### Files

- Added `src/game-core/bullet-time.ts` and `src/game-core/bullet-time.test.ts`.
- Updated `src/game-core/encounter.ts`, `src/input.ts`, `src/input.test.ts`,
  `src/main.ts`, `src/main.test.ts` and `index.html`.
- Updated architecture, bullet time, combat, enemy AI, project status,
  roadmap and tickets BLACKSITE-013 and BLACKSITE-014.

### Automated validation

All 93 Vitest tests passed in 18 files. They cover activation, depletion,
regeneration, held input, time scales, timer continuity, focus loss,
death and restart. Strict TypeScript and production bundling passed with
the existing chunk size warning. No lint script is configured.

### Limitations and next ticket

Enemy projectiles and hazards have reserved scales only. The user approved
proceeding to BLACKSITE-015.
