# BLACKSITE-INV-008 — Equipment stat bonuses

## Status

Complete

## Dependencies

BLACKSITE-INV-007

## Objective and requirements

Apply equipment, attachment and rarity modifiers to supported attributes and display effective values.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Check swapping and removal undo bonuses without drift. Verify Energy and sprint rules in play.
- [x] Relevant automated regressions pass and human review is recorded.

## Implementation and validation

Equipment stats now drive player defenses, Energy, ranged attacks and blade
strikes. See equipment-stats.ts, encounter, loadout, energy, player, melee,
projectiles, the player renderer, stat-display, backpack-panel and customization.
The inventory spec records provisional tuning and inactive accuracy and
legendary effects.

All 369 tests passed with four workers, including new loadout and melee
regressions. Both production builds passed with chunk size warnings.
Automated checks cover removal, swaps, caps, regeneration, sprint drain,
armor, critical damage, reload progress and quick strikes.

1. Equip the starter Energy core. Confirm 110 maximum, no instant refill,
   normal Shift sprint and delayed recovery. Remove it at full charge and
   check that Energy clamps to 100. Repeat and check for stacking.
2. Install and detach the phase chip. Check reload time in inspection and
   in play. Switch rifles and confirm each keeps its bonuses and magazine.
3. Equip and remove armor, compare the footer and check damage taken.
   Try F with a rifle selected and confirm quick melee preserves selection.

Human validation approved on 2026-12-16.
