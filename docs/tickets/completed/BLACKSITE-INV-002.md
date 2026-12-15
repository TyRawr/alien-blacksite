# BLACKSITE-INV-002 — Item definitions and equipment instances

## Status

Complete

## Dependencies

BLACKSITE-INV-001

## Objective and requirements

Define the item catalog, footprints and stable instance creation. Keep mutable attributes separate from shared definitions.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Create two instances from one definition and verify distinct IDs and independent state.
- [x] Relevant automated regressions pass and human review is recorded.

## Completion report

Added src/game-core/items.ts and items.test.ts. Updated inventory.ts for
material stacks and independent copies of equipment attributes. Updated
the inventory spec, roadmap links and project handoff.

All 9 targeted tests and 321 suite tests passed. Production build and
strict TypeScript passed with the existing Vite chunk warning.

Human review pending. Two rifles from a fresh session receive gear-1 and
gear-2. Setting power on the first leaves the second unchanged. A 2×3 vest
rotates to 3×2 and keeps its ID and attributes across packs. No UI changes.
Stack limits and scrap size are provisional. Energy core sizing remains open.

## Human review

Accepted on 2026-12-15 through the instruction to proceed to INV-003 after the completion report.
