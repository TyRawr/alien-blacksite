# BLACKSITE-GEN-002 — Room footprints, sockets and rotation

## Status

Backlog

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

- [ ] Entry, Combat and Final fit the chosen grid without rounding or silently resizing doors.
- [ ] Allowed quarter turns preserve clearance and socket identity. Repeated instances have independent state and stable IDs.

## Validation

**Automated** — Test each supported orientation, inverse transforms, invalid envelopes, socket clearance and unchanged fixed layouts.

**Human** — Inspect transformed examples, including Entry traversal and door approaches. Document chosen conventions.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
