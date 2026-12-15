# BLACKSITE-GEN-009 — Seed regression and failure handling

## Status

Backlog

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

- [ ] Repeated runs reproduce layout and initial content. The routine set generates playable layouts within configured limits.
- [ ] Failures identify seed, versions, floor and reason. Impossible configurations terminate cleanly. Tests demonstrate meaningful variation.

## Validation

**Automated** — Run both sets and report sample size, failures, retries and timing. Inject an invalid fixture to verify diagnostics.

**Human** — Replay representative layouts and any corrected failures in the client. Review recurring layout or balance issues.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
