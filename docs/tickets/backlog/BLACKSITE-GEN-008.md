# BLACKSITE-GEN-008 — Explicit floor transitions and expedition state

## Status

Backlog

## Objective

Connect independently generated floors into a single expedition.

## Dependencies

BLACKSITE-GEN-007

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Use an explicit transition location on nonfinal floors.
- Separate logical floor index from physical height.
- Carry health, Energy, ammo and cumulative results across transitions.
- Document handling of pending actions and floor-local state.
- Prepare a valid destination before leaving the current floor.

## Out of Scope

Continuous stacked scenes, inter-floor stair simulation and backend persistence.

## Acceptance Criteria

- [ ] Required clears gate each transition. A single interaction advances exactly once. Only the last floor offers extraction.
- [ ] Old actors, shots, colliders and input cannot leak across floors. Failed generation leaves the current expedition usable. Restart returns to the initial floor.

## Validation

**Automated** — Test a two-floor run, resource transfer, repeated input, failed transition, death, restart and independent floor replay.

**Human** — Play through a transition and extraction. Check arrival safety, HUD continuity, loading and resource balance.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
