# BLACKSITE-ATT-032 — Assault rifle / laser

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-002](BLACKSITE-WPN-002.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible laser slot for the assault rifle using the existing customization UI.
Follow the rifle tip during sustained fire and when swapping primary slots.

Show a thin translucent red beam and a small endpoint dot on contact. Use current aim and collision rules including cover and changes in elevation. Hide on unequip and pause. No stat, damage, targeting or hit detection changes.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Check that the beam and endpoint match the simulated path and that removal leaves no visual artifacts.
- [ ] Add automated coverage and review the assault rifle at gameplay zoom and in the inventory.
