# BLACKSITE-GEN-008 — Explicit floor transitions and expedition state

## Status

Complete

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

- [x] Required clears gate each transition. A single interaction advances exactly once. Only the last floor offers extraction.
- [x] Old actors, shots, colliders and input cannot leak across floors. Failed generation leaves the current expedition usable. Restart returns to the initial floor.

## Validation

**Automated** — Test a two-floor run, resource transfer, repeated input, failed transition, death, restart and independent floor replay.

**Human** — Play through a transition and extraction. Check arrival safety, HUD continuity, loading and resource balance.

## Implementation Notes

Updated expedition generation, room placement and validation, encounter
state, main client lifecycle, HUD, scene markers and tests. Updated README,
architecture, design, generation docs, roadmap and handoff.
Seeded development runs default to two floors. Add `&floors=1` to
reproduce a previous single-floor run. See [state transfer rules](../../systems/FLOOR_GENERATION.md#multiple-floors).

## Completion Report

Automated acceptance passed. All 309 tests passed with four workers.
Strict TypeScript, game and physics builds and whitespace checks passed.
Vite retained bundle size warnings. Headless client tests covered a failed
lift and retry, repeated input, disposed scenes, carryover, second-floor
victory and defeat, restart, independent replay and invalid pads.
Controlled damage was used to accelerate wave clears.

Browser playtesting remains pending. Open `?seed=3`, clear the required
fight, find the blue ring and press E. Verify Floor 2/2, safe arrival,
resources and load time. Extract at the green ring, restart, then test
defeat. Check fresh resources and Floor 1/2 after both outcomes.

Human approval received 2026-12-15.
