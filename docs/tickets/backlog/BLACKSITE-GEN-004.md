# BLACKSITE-GEN-004 — Grid placement and door connections

## Status

Backlog

## Objective

Turn a logical graph into a non-overlapping floor with usable doors.

## Dependencies

BLACKSITE-GEN-002, BLACKSITE-GEN-003

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Select compatible templates and rotations in deterministic order.
- Add the minimum authored socket variants needed for branches.
- Reserve rectangular XZ cells within bounds.
- Match opposing ground-level openings by position, width and type.
- Bound retries and report failures with replay inputs.

## Out of Scope

Runtime rendering, arbitrary room packing and automatic carving through cover.

## Acceptance Criteria

- [ ] Every graph edge owns one reciprocal socket pair. Unmatched doors stay sealed, including adjacent rooms without edges.
- [ ] No overlapping cells or out-of-bounds rooms. Failed attempts leave no reservations or open sockets behind.

## Validation

**Automated** — Exercise turns, branches, negative coordinates, tight bounds, mismatched openings and impossible placements. Compare repeated layouts.

**Human** — Inspect a branched floor and a rejected placement with its failure reason.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
