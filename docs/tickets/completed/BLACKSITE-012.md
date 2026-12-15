# BLACKSITE-012: Ammunition and Reloading

## Status

Complete

## Objective

Replace unlimited ammunition with magazine capacity,
reserve ammunition, and a timed reload mechanic.

## Dependencies

- BLACKSITE-006
- BLACKSITE-011

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md
- docs/systems/INVENTORY.md

## Requirements

- Extend the existing weapon definition with:
  - Magazine capacity
  - Reload duration
  - Initial reserve ammunition
- Suggested initial values:
  - Magazine capacity: 30
  - Reserve ammunition: 120
  - Reload duration: 1.8 seconds
- Store current magazine and reserve ammunition
  independently of the weapon definition.
- Consume one round per successfully fired projectile.
- Prevent firing when the magazine is empty.
- Press R to initiate a reload.
- Support automatic reload when attempting to fire with
  an empty magazine and available reserve ammunition.
- Prevent reloading a full magazine.
- Prevent reloading when reserve ammunition is zero.
- Prevent firing during reload.
- Transfer ammunition from reserve to magazine only
  when reload completes.
- Preserve remaining ammunition during partial reloads.
- Never create or destroy ammunition through reloading.
- Do not restart an active reload when R is pressed again.
- Allow movement and aiming while reloading.
- Use simulation time for reload duration.
- Cancel reload state on player death.
- Reset ammunition and reload state when restarting.
- Display temporary ammunition and reload information
  using the existing debug interface.

## Automated Tests

- Firing consumes ammunition.
- Empty magazines prevent firing.
- Partial reloads transfer the correct ammunition.
- Reloading conserves total ammunition.
- Reloading with limited reserve works correctly.
- Full magazines cannot initiate reload.
- Empty reserves cannot initiate reload.
- Reload duration is enforced.
- Repeated reload commands do not reset the timer.
- Restart restores initial ammunition.

## Out of Scope

- Multiple ammunition types
- Multiple weapons
- Inventory interface
- Ammunition pickups
- Weapon switching
- Weapon attachments
- Reload animations

## Acceptance Criteria

Checks reflect automated validation and review.

- [x] Magazine ammunition decreases when firing.
- [x] Empty magazines prevent further firing.
- [x] Manual and automatic reloads work.
- [x] Reloading takes the configured duration.
- [x] Reserve ammunition is consumed correctly.
- [x] Movement and aiming remain available while reloading.
- [x] Ammunition and reload state are visible.
- [x] Restart resets ammunition correctly.
- [x] Existing tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-013.

1. Run `npm run dev`, open the printed URL and check AMMO 30 / 120.
2. Fire five single shots toward an empty wall. Check 25 / 120.
3. Press R repeatedly while moving and aiming. Check the countdown
   completes after 1.8 seconds without restarting. Confirm 30 / 115.
4. Hold fire until empty. Confirm automatic reload, a pause in firing
   and resumed fire after the countdown.
5. Exhaust the remaining reserve. Verify 0 / 0 stays empty even with R
   or held fire. Let enemies defeat the player and click Restart.
6. Verify 30 / 120. Repeat defeat during a partial reload and check
   that Restart clears the countdown and restores all ammunition.

## Completion Report

BLACKSITE-006 and BLACKSITE-011 are approved. The existing projectile
system owns mutable ammunition separately from configuration. It uses
fixed simulation time for transfers and the existing encounter reset
for fresh counts. No inventory system or new dependencies were added.

### Files

- Updated `src/game-core/projectiles.ts`, `encounter.ts` and both tests.
- Updated `src/input.ts`, `src/main.ts`, both tests, `index.html` and
  `src/renderer/projectiles.test.ts`.
- Updated architecture, combat, bullet time, project status, roadmap
  and tickets BLACKSITE-011 and BLACKSITE-012.

### Automated validation

78 tests passed in 16 files. Coverage includes exact shot costs, reload
timing, limited reserves, exhaustion, movement, aim, cancellation and
restart. The 60-second mesh stress test uses a test-only 600-round
magazine to maintain continuous fire. Strict TypeScript and Vite build
passed with the existing chunk size warning. No lint script is configured.

### Limitations and next ticket

The display is temporary. There are no pickups or reload animations.
The user approved proceeding to BLACKSITE-013.
