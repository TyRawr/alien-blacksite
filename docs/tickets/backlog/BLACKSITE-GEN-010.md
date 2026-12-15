# BLACKSITE-GEN-010 — Generated expeditions as the default game

## Status

Backlog

## Objective

Make validated procedural expeditions the normal start path.

## Dependencies

BLACKSITE-GEN-009

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Select the expedition seed at startup and expose a documented replay path.
- Keep fixed layouts available for regression checks.
- Define restart seed behavior and recover cleanly when generation exhausts its attempts.
- Update setup and system docs to match shipped behavior.

## Out of Scope

Phase 3 inventory, permanent progression and online services.

## Acceptance Criteria

- [ ] Normal startup launches a generated expedition. A recorded seed and matching versions reproduce the initial layouts.
- [ ] Restart, extraction, failure recovery and existing development previews work without stale state or duplicate simulation loops.

## Validation

**Automated** — Run startup and replay tests, seed regressions, the full suite and both builds. Verify the production entry point.

**Human** — Play a fresh expedition, reproduce it from its seed and verify restart after defeat. Review route variety, balance and startup performance during play.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
