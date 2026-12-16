# BLACKSITE-ATT-019 — Flamethrower / grip

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-004](BLACKSITE-WPN-004.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible grip slot for the flamethrower using the existing customization UI.
Review stream stability during movement. Check a target entering and leaving the cone.

Review the proposed handling effect first. Accuracy has no active spread model. Do not introduce recoil, random deviation or aim lag in this ticket. If the effect is unavailable, show it as inactive.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the flamethrower at gameplay zoom and in the inventory.
