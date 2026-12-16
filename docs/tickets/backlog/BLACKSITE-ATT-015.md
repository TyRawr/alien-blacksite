# BLACKSITE-ATT-015 — Sniper rifle / muzzle

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-005](BLACKSITE-WPN-005.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible muzzle slot for the sniper rifle using the existing customization UI.
Review recoil recovery after a shot. Preserve the original line through all victims.

Review the proposed handling effect first. Accuracy has no active spread model. Do not introduce recoil, random deviation or aim lag in this ticket. If the effect is unavailable, show it as inactive.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the sniper rifle at gameplay zoom and in the inventory.
