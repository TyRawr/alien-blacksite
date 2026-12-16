# BLACKSITE-ATT-024 — Flamethrower / magazine

## Status

Backlog

## Dependencies

[BLACKSITE-WPN-004](BLACKSITE-WPN-004.md) and [weapon customization](../../systems/INVENTORY.md).

## Objective and requirements

Add a compatible magazine slot for the flamethrower using the existing customization UI.
Use fuel capacity and refill time. Check depletion during a continuous stream.

Test partial reload, interrupted reload and removal with a full magazine. Agree on overflow handling before implementation. Changes must never create or silently delete ammunition.

## Acceptance criteria and validation

- [ ] Test installation, incompatible items, occupied slots and removal. Preserve other attachments and item identity across swaps and floor transitions.
- [ ] Compare the unmodified weapon, installed effect and removal in the preview and in play. Check for stacking after repeated swaps.
- [ ] Add automated coverage and review the flamethrower at gameplay zoom and in the inventory.
