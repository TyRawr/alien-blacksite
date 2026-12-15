# BLACKSITE-GEN-005 — Floor connectivity and traversal validation

## Status

Backlog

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

- [ ] Disconnected, obstructed and unsafe layouts fail with a reason and replay data.
- [ ] Valid mandatory routes need no precision jumps. Ground enemies can reach combat areas and perimeter gaps cannot bypass gates.

## Validation

**Automated** — Mutate valid fixtures to block a doorway, isolate a spawn, expose a boundary or require an unsupported elevation change. Include valid ramps and sealed sockets.

**Human** — Review one accepted route and the rejection reasons for broken fixtures.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
