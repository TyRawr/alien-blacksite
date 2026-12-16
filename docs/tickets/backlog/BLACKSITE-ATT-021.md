# BLACKSITE-ATT-021 — Pistol / magazine

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-001](../in-progress/BLACKSITE-WPN-001.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible magazine slot for the pistol using the existing customization UI.
Review capacity and reload time with the finite 12 loaded and 36 reserve baseline.

Test partial reload, interrupted reload and removal with a full magazine. Agree on overflow handling before implementation. Changes must never create or silently delete ammunition.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the pistol at gameplay zoom and in the inventory.
