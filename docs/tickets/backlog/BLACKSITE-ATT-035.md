# BLACKSITE-ATT-035 — Sniper rifle / laser

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-005](BLACKSITE-WPN-005.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible laser slot for the sniper rifle using the existing customization UI.
Continue through eligible enemies to the terminal surface, showing where the piercing round stops.

Show a thin translucent red beam and a small endpoint dot on contact. Use current aim and collision rules including cover and changes in elevation. Hide on unequip and pause. No stat, damage, targeting or hit detection changes.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Check that the beam and endpoint match the simulated path and that removal leaves no visual artifacts.
- [ ] Add automated coverage and review the sniper rifle at gameplay zoom and in the inventory.
