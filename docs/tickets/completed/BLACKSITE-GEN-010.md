# BLACKSITE-GEN-010 — Generated expeditions as the default game

## Status

Complete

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

- [x] Normal startup launches a generated expedition. A recorded seed and matching versions reproduce the initial layouts.
- [x] Restart, extraction, failure recovery and existing development previews work without stale state or duplicate simulation loops.

## Validation

**Automated** — Run startup and replay tests, seed regressions, the full suite and both builds. Verify the production entry point.

**Human** — Play a fresh expedition, reproduce it from its seed and verify restart after defeat. Review route variety, balance and startup performance during play.

## Implementation Notes

Updated src/main.ts, src/expedition.ts and their tests, README, architecture,
design, generation docs, roadmap and handoff. Both builds draw a fresh seed
on root load. Restart reuses floor one. Numeric seed replay and ?fixed=1
work in both builds. Room previews remain development-only.

## Completion Report

All 312 tests passed with four workers, including headless startup, lift
failure and retry, extraction, defeat and restart with one loop. The 131-seed
sweep passed 393 cases in 95.70 s with 358 extra placement attempts and
no validation retries. Strict TypeScript, both builds and whitespace checks
passed. Vite chunk warnings remain.

A Node smoke check ran the production bundle through HUD seed selection
for random, numeric, single-floor, fixed and invalid URLs. An incomplete
window stub initially caused a physics error. Replaying seed 2932499190
with window bound to the global object succeeded. WebGL was not exercised.

Play the root URL, note the HUD seed, replay with ?seed=NUMBER and compare
the route. Restart after defeat, then complete the lift and extraction.
Refresh the root URL to review variety, startup time and balance.

Human verification and approval received 2026-12-15. Phase 2 complete.
