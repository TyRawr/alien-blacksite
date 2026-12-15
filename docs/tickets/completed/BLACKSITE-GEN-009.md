# BLACKSITE-GEN-009 — Seed regression and failure handling

## Status

Complete

## Objective

Catch generation and progression defects with reproducible headless tests.

## Dependencies

BLACKSITE-GEN-008

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Run a documented deterministic seed set across floor indices and content variations.
- Check graph, placement, population and progression invariants, including retries.
- Keep a fast routine set and a larger repeatable sweep.
- Record failing seeds as regression cases.

## Out of Scope

Hosted telemetry, benchmark infrastructure and commercial-scale certification.

## Acceptance Criteria

- [x] Repeated runs reproduce layout and initial content. The routine set generates playable layouts within configured limits.
- [x] Failures identify seed, versions, floor and reason. Impossible configurations terminate cleanly. Tests demonstrate meaningful variation.

## Validation

**Automated** — Run both sets and report sample size, failures, retries and timing. Inject an invalid fixture to verify diagnostics.

**Human** — Replay representative layouts and any corrected failures in the client. Review recurring layout or balance issues.

## Implementation Notes

Added src/seed-regression.test.ts, the package.json sweep command and
README replay instructions. No gameplay changes. The suite runs production
graph, placement, traversal and population checks, verifies required fights
and destination placement, then compares rooms with an independent replay.
The one-attempt fixture verifies bounded failure and replay diagnostics.
Existing validate-floor tests exercise rejected layouts and successful retries.

## Completion Report

All 311 tests passed with four workers. Strict TypeScript and both builds
passed with existing Vite chunk warnings. The routine set covered 8 seeds
and 24 cases in 6.10 s with 13 placement retries and no validation retries
or failures. All eight single-floor layouts had distinct room origins and
the set included all three reward types.

The extended sweep passed twice. The measured repeat covered 131 seeds
and 393 cases in 99.38 s with 358 placement retries, no validation retries
and zero failures. There were 77 distinct single-floor origin sequences.
No failed seed needed promotion to the routine set.

Browser validation pending. Play `?seed=3` through both floors and
`?seed=11&floors=1` including optional branches. Check for repetitive
layouts, blocked progression and resource balance through extraction.
Human approval received 2026-12-15.
