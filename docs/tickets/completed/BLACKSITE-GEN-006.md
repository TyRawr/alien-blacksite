# BLACKSITE-GEN-006 — Encounter, loot and lighting placement

## Status

Complete

## Objective

Populate validated rooms using existing gameplay content.

## Dependencies

BLACKSITE-GEN-005

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Assign encounter definitions, viable wave slots, loot opportunities and lighting presets deterministically by room role.
- Respect entry safety and optional branches.
- Revalidate populated objectives and spawn clearance.
- Keep runtime drops and mutable wave state separate from template data.

## Out of Scope

New enemies, loot rarity, inventory and a lighting overhaul.

## Acceptance Criteria

- [x] Every required encounter can spawn and complete with gates closed. Optional rooms never silently gate extraction.
- [x] Repeated templates have independent state. Identical inputs reproduce initial content without prescribing later player actions.

## Validation

**Automated** — Test insufficient spawn capacity, blocked loot, safe entry, rotated slots and mandatory versus optional encounters.

**Human** — Review sample populations for difficulty, resources and sightlines. Recheck balance in the playable floor ticket.

## Implementation Notes

Added game-core/population.ts and population.test.ts. Updated generation,
placement, room, validate-floor, encounter, renderer atmosphere and scene
tests. Documented role presets and rewards in the generation specs.
The fixed browser facility is unchanged.

## Completion Report

Automated criteria passed. All 19 targeted population and scene tests
and 302 total tests passed with four workers for the full suite. Strict
TypeScript, game and physics builds and whitespace checks passed.
Vite retained existing size warnings.

## Human review

Seed 11, floor 0, extraction. Entry is safe. Both junctions use warm
lighting and waves of 3 and 5. Final uses emergency lighting and waves
of 4, 6 and 8. The 34 required enemies can be cleared without visiting
either branch. Each branch offers one wave of 3 and one guaranteed pickup.

| Branch | Pickup | World XZ |
| --- | --- | --- |
| 0 | 25 Energy | (14, −15) |
| 1 | 25 health | (49, 21) |

Both junctions have clear sightlines from the incoming door approach
to the first ranged slot. Both branches have intervening cover. Check
doorway pressure and reward value during GEN-007 browser playtesting.
The automated clear used controlled damage to verify wave progression.
Difficulty and resource balance remain unverified in play.

## Approval

Human review approved on 2026-12-15.
