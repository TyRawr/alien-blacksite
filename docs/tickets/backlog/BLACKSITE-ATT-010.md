# BLACKSITE-ATT-010 — Sniper rifle / barrel

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-005](BLACKSITE-WPN-005.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible barrel slot for the sniper rifle using the existing customization UI.
Preview projectile speed and damage. Check contact order when a round crosses several enemies in one tick.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the sniper rifle at gameplay zoom and in the inventory.
