# BLACKSITE-ART-002 — Default robot and visible equipment

## Status

Awaiting Human Validation

## Objective

Use the approved [robot](../completed/BLACKSITE-ART-001.md) by default.
Mount active weapons and worn equipment on its animated joints using the
existing loadout. Preserve the previous model for comparison.

## Validation

- [x] Verify weapon selection, quick melee, armor changes and attachment removal.
- [x] Check reset and that repeated changes reuse the same meshes.
- [ ] Review silhouette, weapon grip and movement at gameplay zoom.

## Implementation and validation

[Equipped rifle](../../previews/robot-rifle.png) · [Blade](../../previews/robot-blade.png) ·
[Pistol](../../previews/robot-sidearm.png) · [Power pack](../../previews/robot-pack.png)

The player view mounts the robot by default. Main and robot-equipment.ts
read the equipped map, active slot and melee state. Robot.ts positions the
hands and samples the active muzzle. Player and projectiles share a launch
origin for both firearms. The prior model remains available via `?robot=0`.
Identical item types use the same appearance regardless of rarity.

Chromium close-ups used a staged loadout. Main, robot and player-model tests
cover selection, melee, pose, mounts and projectile origin. All 414 tests
and both builds passed with the existing chunk warning.

Deploy and switch between slots 3 and 4, then try F. Equip a rifle, armor,
core and relays as available. Install and remove an optic. Verify each
change after closing Tab, including after switching floors. Check both hands
while aiming close to the feet and strafing. Review clipping during jumps.

## Revision — rifle projectile size

Halved all three dimensions of the assault rifle streak in
src/renderer/projectiles.ts. Added size assertions in projectiles.test.ts.
All 28 targeted simulation and renderer tests passed. Check sustained fire
at gameplay zoom with the rifle from `?cheat=1`.
