# BLACKSITE-GEN-001 — Seeded generation and versioning

## Status

Complete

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

- [x] Identical inputs reproduce a known sequence across runs.
- [x] Generating floors in a different order leaves each sequence unchanged. Invalid inputs fail clearly.

## Validation

**Automated** — Test known vectors, boundary seeds, version metadata and isolation from unrelated random draws.

**Human** — Review a replay example and the rules for changing versions.

## Implementation Notes

Added src/game-core/generation.ts and generation.test.ts. Each floor has
an independent stream and immutable metadata. The expedition seed and
zero-based floor index are unsigned 32-bit integers. Versions start at 1.
Updated the floor generation and procedural generation docs, roadmap and
project status. No runtime integration or new dependencies.

## Completion Report

Both automated criteria passed. All 11 targeted tests and 241 total tests
passed, along with strict TypeScript, both builds and whitespace checks.
Vite retained its bundle size warnings. No lint or structure script exists.

Review the [replay example and version rules](../../systems/FLOOR_GENERATION.md#seed-replay).
Confirm that seed 42 on floor index 2 starts at 294605229 and that replay
begins with the same draw. No browser changes are expected.

## Approval

Human review approved on 2026-12-15.
