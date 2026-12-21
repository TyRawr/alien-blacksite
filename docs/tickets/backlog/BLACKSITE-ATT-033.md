# BLACKSITE-ATT-033 — Grenade launcher / laser

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-003](../in-progress/BLACKSITE-WPN-003.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible laser slot for the grenade launcher using the existing customization UI.
Mark the first orb impact point. Exclude the blast radius from the line.

Show a thin translucent red beam and a small endpoint dot on contact. Use current aim and collision rules including cover and changes in elevation. Hide on unequip and pause. No stat, damage, targeting or hit detection changes.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Check that the beam and endpoint match the simulated path and that removal leaves no visual artifacts.
- [ ] Add automated coverage and review the grenade launcher at gameplay zoom and in the inventory.
