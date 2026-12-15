# BLACKSITE-GEN-007 — Playable generated floor and extraction

## Status

Complete

## Objective

Play one generated expedition from safe entry through combat to extraction.

## Dependencies

BLACKSITE-GEN-006

## Relevant Documentation

- [Floor generation](../../systems/FLOOR_GENERATION.md)
- [Current facility and templates](../../systems/PROCEDURAL_GENERATION.md)

## Requirements

- Wire a reproducible generated floor into the client.
- Use the same instances for Babylon.js, Rapier, navigation, encounter ownership and HUD.
- Preserve the shared 60 Hz loop and development room previews.
- Make the seed and versions available for debugging.
- In development, support reproducible numeric seeds such as `?seed=42` and a fresh seed per refresh with `?seed=random`. Show the resolved seed for replay.

## Out of Scope

Multiple active floors and persistent saves.

## Acceptance Criteria

- [x] Branch traversal, backtracking, lockdowns and repeated templates preserve room state. Sealed doors block actors and attacks.
- [x] Only required clears unlock extraction. Victory, defeat and restart clear transient state. Failed generation never loads a partial scene.

## Validation

**Automated** — Test route transitions, gate collision, mandatory clears, optional rooms, extraction and clean restart with known seeds.

**Human** — Play distinct seeds through extraction and defeat. Check aiming, lighting near rotated openings, melee, Energy, drops, HUD and responsiveness.

## Implementation Notes

Added src/expedition.ts and its tests. Updated main and main tests,
index.html, HUD and CSS, encounter reset, README, system docs, design,
architecture, roadmap and handoff. Development-only startup resolves the
seed before scene construction. Invalid seeds and generation failures
fall back to the fixed map with a HUD warning. All branch locks now
reset and the extraction hint follows Final's orientation.

## Completion Report

Automated acceptance passed. All 306 tests passed with four workers.
Strict TypeScript, both builds and whitespace checks passed. Vite still
warns about bundle size. Verified the local Vite server serves the
updated HTML and seed code. Headless tests used Babylon NullEngine,
controlled wave damage and movement from interior door approaches.

Browser playtesting remains pending. Start with `?seed=11`. Confirm the
HUD shows Seed 11, G1 C1. Enter a branch, die during lockdown and restart.
Return through the same gate. Check combat and loot, skip the second
branch and extract on Final's south pad. Compare `?seed=42` with
`?seed=12345`. Refresh `?seed=random` and replay its HUD seed numerically.
Restart must retain the same layout. Check input, lighting and performance
in motion, especially ranged enemies at junction doors.

## Approval

Human playtest approved on 2026-12-15.
