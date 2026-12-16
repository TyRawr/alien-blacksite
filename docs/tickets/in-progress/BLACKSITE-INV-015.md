# BLACKSITE-INV-015 — Full backpack URL cheat

## Status

Awaiting Human Validation

## Objective

Use `?cheat=1` to stock the initial backpack for equipment testing.
Keep the normal starter kit, supply crate and floor generation unchanged.
Use existing playable items only.

## Implementation

main.ts selects cheatBackpack from game-core/backpack.ts only for `cheat=1`.
The market receives the kit once on page load. Restart reuses the edited
kit. Refreshing the page restores the initial contents. README lists URL
examples. Grenades remain pending [WPN-007](../backlog/BLACKSITE-WPN-007.md).

main.test.ts verifies capacity, normal startup, deployment and restart.
All 415 tests and the production build passed with the existing chunk warning.

## Human validation

Open `?fixed=1&cheat=1`, equip a rifle and armor, then deploy. Verify the
robot shows the items and the pack has space. Reload with `?fixed=1` and
check for the normal empty pack.
