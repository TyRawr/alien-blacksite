# BLACKSITE-GEN-005 — Floor connectivity and traversal validation

## Status

Complete

## Objective

Reject unwinnable floors before they enter gameplay.

## Dependencies

BLACKSITE-GEN-004

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Validate independently of rendering.
- Check physical occupancy, envelopes, alignment, player and enemy clearance, door approaches and paths from entry to required objectives and exit.
- Use existing navigation and Rapier checks where appropriate.
- Feed failures into bounded generation retries.

## Out of Scope

General-purpose navigation meshes and new traversal mechanics.

## Acceptance Criteria

- [x] Disconnected, obstructed and unsafe layouts fail with a reason and replay data.
- [x] Valid mandatory routes need no precision jumps. Ground enemies can reach combat areas and perimeter gaps cannot bypass gates.

## Validation

**Automated** — Mutate valid fixtures to block a doorway, isolate a spawn, expose a boundary or require an unsupported elevation change. Include valid ramps and sealed sockets.

**Human** — Review one accepted route and the rejection reasons for broken fixtures.

## Implementation Notes

Added game-core/validate-floor.ts and validate-floor.test.ts and shared
the occupancy calculation in placement.ts. Updated the floor specification,
roadmap and handoff. Three completed layouts can be checked per request.
The fixed browser facility remains unchanged.

## Completion Report

Automated acceptance passed. All 25 placement and validation tests
passed, including 16 new cases. All 295 tests passed with four workers.
Strict TypeScript, game and physics builds and whitespace checks passed.
Vite retained existing size warnings.

## Human review

Seed 11, floor 0, versions 1, default rules. On the first layout the
ground path runs from Entry through Junction A and Junction B to Final's
extraction pad. Both side rooms are reachable. The Entry ramp is optional.
The transition variant reaches the destination room spawn. Interactive
floor changes remain in GEN-008.

| Broken fixture | Rejection |
| --- | --- |
| Cover across Entry's exit | Blocked door approach |
| Full divider separating a Crawler | Unreachable spawn |
| Spare branch socket opened | Exposed perimeter |
| Raised threshold | Unsupported elevation |
| Platform across the only path | Unreachable door entry |
| Missing Final pad | Missing extraction pad |

Seed 3 with a mixed test catalog rejected an overheight room and
accepted the second layout on replay. With only overheight entries,
validation stopped after three rejections.

## Approval

Human review approved on 2026-12-15.
