# BLACKSITE-GEN-006 — Encounter, loot and lighting placement

## Status

Backlog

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

- [ ] Every required encounter can spawn and complete with gates closed. Optional rooms never silently gate extraction.
- [ ] Repeated templates have independent state. Identical inputs reproduce initial content without prescribing later player actions.

## Validation

**Automated** — Test insufficient spawn capacity, blocked loot, safe entry, rotated slots and mandatory versus optional encounters.

**Human** — Review sample populations for difficulty, resources and sightlines. Recheck balance in the playable floor ticket.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
