# BLACKSITE-INV-003 — Loot rarity and randomized attributes

## Status

Complete

## Dependencies

BLACKSITE-INV-002

## Objective and requirements

Generate five rarity tiers with compatible bonuses using an explicit random source. Preserve generated attributes on transfer.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Test tier boundaries, repeatable rolls and transfers. Inspect examples of each tier.
- [x] Relevant automated regressions pass and human review is recorded.

## Completion report

Added src/game-core/rarity.ts and rarity.test.ts. Updated items.ts and
inventory.ts to create and carry rolls. Updated the inventory spec,
roadmap links and project handoff. All 22 targeted and 334 suite tests
passed. Strict TypeScript and production build passed with the existing
Vite size warning.

### Human review

Rifle examples from boundary tests with all subsequent draws set to zero.

| First draw | Tier | Bonuses | Effect |
| --- | --- | --- | --- |
| 0 | Common | None | None |
| 0.60 | Uncommon | +1 damage | None |
| 0.85 | Rare | +1 damage, +1 reload speed | None |
| 0.95 | Epic | +1 damage, +1 reload speed, +1 accuracy | None |
| 0.99 | Legendary | +1 damage, +1 reload speed, +1 accuracy | Refund on critical hit |

Rates, pools, values and effect choices are provisional. Rolls are data
only. Client display and gameplay modifiers are separate tickets.

Accepted on 2026-12-15 through the instruction to proceed to INV-004 after the completion report.
