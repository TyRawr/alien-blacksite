# BLACKSITE-GEN-007 — Playable generated floor and extraction

## Status

Backlog

## Objective

Play one generated expedition from safe entry through combat to extraction.

## Dependencies

BLACKSITE-GEN-006

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Wire a reproducible generated floor into the client.
- Use the same instances for Babylon.js, Rapier, navigation, encounter ownership and HUD.
- Preserve the shared 60 Hz loop and development room previews.
- Make the seed and versions available for debugging.

## Out of Scope

Multiple active floors and persistent saves.

## Acceptance Criteria

- [ ] Branch traversal, backtracking, lockdowns and repeated templates preserve room state. Sealed doors block actors and attacks.
- [ ] Only required clears unlock extraction. Victory, defeat and restart clear transient state. Failed generation never loads a partial scene.

## Validation

**Automated** — Test route transitions, gate collision, mandatory clears, optional rooms, extraction and clean restart with known seeds.

**Human** — Play distinct seeds through extraction and defeat. Check aiming, lighting near rotated openings, melee, Energy, drops, HUD and responsiveness.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
