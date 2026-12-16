# BLACKSITE-ATT-031 — Pistol / laser

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-001](../in-progress/BLACKSITE-WPN-001.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible laser slot for the pistol using the existing customization UI.
Follow the animated pistol tip during idle, strafing and close floor aim.

Show a thin translucent red beam and a small endpoint dot on contact. Use current aim and collision rules including cover and changes in elevation. Hide on unequip and pause. No stat, damage, targeting or hit detection changes.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Check that the beam and endpoint match the simulated path and that removal leaves no visual artifacts.
- [ ] Add automated coverage and review the pistol at gameplay zoom and in the inventory.
