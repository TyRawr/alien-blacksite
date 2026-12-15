# BLACKSITE-GEN-002 — Room footprints, sockets and rotation

## Status

Complete

## Objective

Adapt authored rooms for reuse without changing fixed facility or preview behavior.

## Dependencies

BLACKSITE-GEN-001

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Extend existing template validation and instantiation.
- Check grid increments, door widths and vertical envelopes against actual geometry, player clearance and camera needs.
- Keep dimensions centralized.
- Transform geometry, surfaces, ramp direction, fixtures, sockets, spawns and objectives together.

## Out of Scope

Free rotation, generated traversal puzzles and general 3D packing.

## Acceptance Criteria

- [x] Entry, Combat and Final fit the chosen grid without rounding or silently resizing doors.
- [x] Allowed quarter turns preserve clearance and socket identity. Repeated instances have independent state and stable IDs.

## Validation

**Automated** — Test each supported orientation, inverse transforms, invalid envelopes, socket clearance and unchanged fixed layouts.

**Human** — Inspect transformed examples, including Entry traversal and door approaches. Document chosen conventions.

## Implementation Notes

Updated game-core room, templates, validate-room and facility, main,
renderer atmosphere and scene. Added developer preview rotations.
[Grid conventions](../../systems/FLOOR_GENERATION.md#room-grid-and-clearance)
use one-unit cells, three-unit doorways and four units above the floor.
The fixed expedition and unrotated previews retain their original layouts.

## Completion Report

Both automated criteria passed. Rotation, traversal and scene tests cover
inverse transforms, all 12 previews, socket alignment, physical crossing,
ramp ascent, stairs, fixtures, extraction markings and camera bounds.
All 257 tests passed. Strict TypeScript, game and physics builds and
whitespace checks passed. Vite retained existing chunk size warnings.

Browser inspection is pending. In development open
`?room=entry&rotation=90`. Walk up the ramp toward +Z (W+D), cross
the deck and descend the steps. Approach the sealed north door. Compare
`?room=combat&rotation=180` and `?room=final&rotation=270` for lighting,
door clearance and pad position. Return to / for the fixed facility.

## Approval

Human validation approved on 2026-12-15. This closes the pending review.
