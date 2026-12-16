# BLACKSITE-ATT-026 — Pistol / stock

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-001](../in-progress/BLACKSITE-WPN-001.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible stock slot for the pistol using the existing customization UI.
Review recovery between pistol shots and a compact visual fit during movement.

Review the proposed handling effect first. Accuracy has no active spread model. Do not introduce recoil, random deviation or aim lag in this ticket. If the effect is unavailable, show it as inactive.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the pistol at gameplay zoom and in the inventory.
