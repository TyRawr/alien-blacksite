# BLACKSITE-GEN-004 — Grid placement and door connections

## Status

Complete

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

- [x] Every graph edge owns one reciprocal socket pair. Unmatched doors stay sealed, including adjacent rooms without edges.
- [x] No overlapping cells or out-of-bounds rooms. Failed attempts leave no reservations or open sockets behind.

## Validation

**Automated** — Exercise turns, branches, negative coordinates, tight bounds, mismatched openings and impossible placements. Compare repeated layouts.

**Human** — Inspect a branched floor and a rejected placement with its failure reason.

## Implementation Notes

Added game-core/placement.ts and placement.test.ts. Updated socket
compatibility in room.ts and added a generation-only Combat junction in
templates.ts. Updated floor and procedural generation docs, roadmap and
handoff. Recorded approved seed URL controls in GEN-007.

## Completion Report

Both automated criteria passed. Nine targeted tests cover 64 seeds,
a shared wall without an edge, deterministic backtracking, incompatible
doors, bounds and exhaustion. All 279 tests passed with four workers.
Strict TypeScript and both builds passed with existing size warnings.

## Human review

Seed 11, floor 0, extraction, versions 1 and default rules. North is up.
The diagram shows connections and approximate positions.

```text
                        Branch 1
                            |
Entry ─── Junction A ── Junction B
              |             |
          Branch 0        Final
```

| Node | Center (X, Z) | Rotation |
| --- | --- | --- |
| Entry | (0, 0) | 0° |
| Junction A | (18, −2) | 180° |
| Junction B | (38, −6) | 90° |
| Final | (36, −28) | 270° |
| Branch 0 | (14, −22) | 90° |
| Branch 1 | (42, 14) | 270° |

The six rooms fit in 15 attempts. Both optional branches end at sealed
spare doors. With halfExtent 7 the same seed fails after four attempts
with “outside grid bounds”. A 14 × 14 grid cannot fit Entry's 16 × 14
footprint in any orientation. No partial floor is returned.

Review the connections and rejection above. The browser still uses
the fixed three-room map. Seed URL controls are scheduled for GEN-007.

## Approval

Approved to proceed on 2026-12-15.
