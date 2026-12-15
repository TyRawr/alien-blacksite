# BLACKSITE-GEN-003 — Seeded room graphs and progression routes

## Status

Complete

## Objective

Describe connected floor layouts before selecting physical rooms.

## Dependencies

BLACKSITE-GEN-001

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Generate stable node and edge IDs, one entry, a required path to a transition or final extraction, and configurable optional branches.
- Identify mandatory encounters separately from optional rooms.
- Bound graph size and socket demand.

## Out of Scope

Spatial placement and new lock or key mechanics.

## Acceptance Criteria

- [x] Every node is reachable and each floor has one appropriate destination.
- [x] A fixed seed reproduces the graph. A sample set includes distinct paths and branching layouts.

## Validation

**Automated** — Test minimum layouts, branch limits, impossible constraints, duplicate edges and deterministic ordering.

**Human** — Trace required and optional routes in sample graphs and review expected expedition length.

## Implementation Notes

Added src/game-core/room-graph.ts and room-graph.test.ts. The graph
uses the floor stream for route length, branch count and junctions.
IDs are floor-local. See the floor generation spec, roadmap and handoff.
The playable facility remains fixed.

## Completion Report

Both automated criteria passed. The 13 graph tests cover a 64-seed
sample, a replay fixture, limits, ordering and invalid configurations.
Both builds and strict TypeScript passed with existing Vite size warnings.
Default parallel runs twice exceeded the five-second limit in main.test.ts.
That test passed alone in 1.47 seconds and all 270 tests passed with
`npm test -- --maxWorkers=4`. Test settings remain unchanged.

Review the [sample routes and pacing](../../systems/FLOOR_GENERATION.md#replay-examples)
before approval. No browser changes expected.

## Approval

Human review approved on 2026-12-15.
