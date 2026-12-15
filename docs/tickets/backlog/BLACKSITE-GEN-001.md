# BLACKSITE-GEN-001 — Seeded generation and versioning

## Status

Backlog

## Objective

Reproduce a floor independently of render timing and activity on other floors.

## Dependencies

Approved physics and traversal work through BLACKSITE-PHYS-010.

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Define expedition seed, floor index, derived floor seed and generator/content versions.
- Use a documented deterministic random source isolated from live combat and loot rolls.

## Out of Scope

Room placement, save files and backend services.

## Acceptance Criteria

- [ ] Identical inputs reproduce a known sequence across runs.
- [ ] Generating floors in a different order leaves each sequence unchanged. Invalid inputs fail clearly.

## Validation

**Automated** — Test known vectors, boundary seeds, version metadata and isolation from unrelated random draws.

**Human** — Review a replay example and the rules for changing versions.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
