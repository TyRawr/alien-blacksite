# BLACKSITE-ATT-012 — Assault rifle / muzzle

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-002](BLACKSITE-WPN-002.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible muzzle slot for the assault rifle using the existing customization UI.
Compare recoil and spread over a burst and after release. Keep the existing cadence.

Review the proposed handling effect first. Accuracy has no active spread model. Do not introduce recoil, random deviation or aim lag in this ticket. If the effect is unavailable, show it as inactive.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the assault rifle at gameplay zoom and in the inventory.
