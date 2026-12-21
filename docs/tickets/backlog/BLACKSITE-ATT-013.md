# BLACKSITE-ATT-013 — Grenade launcher / muzzle

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-003](../in-progress/BLACKSITE-WPN-003.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible muzzle slot for the grenade launcher using the existing customization UI.
Review recoil after launch. Preserve orb direction, burst radius and first contact.

Review the proposed handling effect first. Accuracy has no active spread model. Do not introduce recoil, random deviation or aim lag in this ticket. If the effect is unavailable, show it as inactive.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the grenade launcher at gameplay zoom and in the inventory.
