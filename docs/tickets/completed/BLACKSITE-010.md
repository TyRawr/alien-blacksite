# BLACKSITE-010: Enemy Attacks

## Status

Complete

## Objective

Implement telegraphed melee enemy attacks and the initial
player damage interface.

## Dependencies

- BLACKSITE-009

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENEMY_AI.md
- docs/systems/ENERGY.md

## Requirements

- Extend enemy behavior states:
  - Idle
  - Pursue
  - AttackWindup
  - AttackRecovery
  - Dead
- Define configurable melee attack parameters:
  - Attack range: 1.2 world units
  - Attack damage: 10
  - Windup duration: 0.4 seconds
  - Recovery duration: 0.8 seconds
- Transition into AttackWindup when the player is in range.
- Make the windup visually recognizable.
- Stop or reduce enemy movement during the windup.
- At the end of windup, validate target range and line of sight.
- Emit one damage event if the attack is valid.
- Allow players to evade damage by moving out of range.
- Transition into recovery after an attack attempt.
- Prevent further attacks until recovery completes.
- Resume pursuit when the player moves out of range.
- Cancel pending attacks when an enemy dies.
- Use shared simulation time for attack timers.
- Introduce minimal player health state with a default
  maximum of 100.
- Clamp health to the range zero through maximum health.
- Display current player health using a simple debug indicator.
- At zero health, prevent further damage and player actions.
- Defer formal death, game-over and restart flow to ticket 011.
- Permit page reload as the temporary reset mechanism.

## Automated Tests

- Windup and recovery last 24 and 48 shared ticks at defaults, regardless of sprint input.
- Attacks require valid range.
- Attacks do not damage the player before windup completes.
- Leaving attack range prevents damage.
- Walls prevent melee attacks through geometry.
- Each attack emits at most one damage event.
- Recovery prevents immediate repeated attacks.
- Dead enemies cannot complete pending attacks.
- Player health decreases correctly and cannot go below zero.
- Attack timing respects the supplied simulation timestep.

## Out of Scope

- Formal player death and restart sequence
- Full combat HUD
- Armor
- Damage resistance
- Status effects
- Advanced enemy animations

## Acceptance Criteria

Checks reflect automated tests and code review.

- [x] Enemies attack after approaching the player.
- [x] Attack windup is visually identifiable.
- [x] Moving out of range avoids damage.
- [x] Attacks respect cooldown and recovery timing.
- [x] Multiple enemies can attack independently.
- [x] Killing an enemy interrupts its pending attack.
- [x] Player health changes are observable.
- [x] Tests and build pass.

## Human Validation

Pending.

1. Run `npm run dev`, open the printed URL with `?room=combat` and confirm HP starts at 100/100.
2. Move toward one Crawler and stop. Watch it turn gold and grow for
   0.4 seconds. Check that a single hit reduces HP to 90 and the Crawler
   returns to red for 0.8 seconds before winding up again.
3. Move away as the next windup starts. Confirm the miss costs no HP
   and the Crawler resumes pursuit after recovery.
4. Reload, land three hits on one Crawler and land the fourth while it
   winds up. Confirm it disappears without dealing pending damage.
5. Draw several Crawlers toward the center and observe independent attacks.
   At zero HP verify movement, aim and new shots stop. Reload to reset.

After the sprint revision, repeat this check. Sprint away during windup. Verify range can change the outcome without changing attack cadence.

## Completion Report

BLACKSITE-009 was approved. The existing enemy state and fixed step
now support stationary windup and recovery, range and sight checks,
a damage callback and a debug HP display. Projectile resolution runs
before melee to allow interruption. No dependencies added.

### Files

- Added `src/game-core/attacks.ts` and `src/game-core/attacks.test.ts`.
- Updated `index.html`, `src/main.ts`, game-core enemies, pursuit, player
  and projectiles, plus renderer enemies and its test.
- Updated architecture, enemy AI, combat, bullet time, project status,
  roadmap and tickets BLACKSITE-009 and BLACKSITE-010.

### Automated validation

65 Vitest tests passed, including attack timing, sight, evasion, death
interruption, independent timers, windup appearance and zero HP.
Strict TypeScript and Vite production build passed with the existing
chunk size warning. No lint script is configured.

### Limitations and next ticket

Browser review is pending. Reload is the temporary reset. Formal player
death and restart are deferred to BLACKSITE-011 after approval.

## Approval

Human validation approved on 2026-12-15. This closes the earlier pending review.
