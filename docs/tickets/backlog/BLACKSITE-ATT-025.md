# BLACKSITE-ATT-025 — Sniper rifle / magazine

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-005](BLACKSITE-WPN-005.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible magazine slot for the sniper rifle using the existing customization UI.
Review capacity and reload time. Charge one round for a multi-enemy hit.

Test partial reload, interrupted reload and removal with a full magazine. Agree on overflow handling before implementation. Changes must never create or silently delete ammunition.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the sniper rifle at gameplay zoom and in the inventory.
