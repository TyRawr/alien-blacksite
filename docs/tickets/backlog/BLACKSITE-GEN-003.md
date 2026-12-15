# BLACKSITE-GEN-003 — Seeded room graphs and progression routes

## Status

Backlog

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

- [ ] Every node is reachable and each floor has one appropriate destination.
- [ ] A fixed seed reproduces the graph. A sample set includes distinct paths and branching layouts.

## Validation

**Automated** — Test minimum layouts, branch limits, impossible constraints, duplicate edges and deterministic ordering.

**Human** — Trace required and optional routes in sample graphs and review expected expedition length.

## Implementation Notes

Pending implementation.

## Completion Report

Pending validation.
