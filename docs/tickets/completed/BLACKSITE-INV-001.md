# BLACKSITE-INV-001 — Expedition inventory slots and stacking

## Status

Complete

## Objective

Model a temporary, slot-based inventory independently of rendering and input.

## Dependencies

BLACKSITE-GEN-010

## Relevant Documentation

- [Inventory system](../../systems/INVENTORY.md)
- [Planned roguelite rules](../../GAME_DESIGN.md#planned-roguelite-rules)

## Requirements

- Separate item definitions from held instances. Configure slot count and stack limits through data.
- Default to an 8×6 grid with rectangular footprints, rotation and automatic placement.
- Fill matching consumable stacks before empty slots. Return any quantity that did not fit.
- Keep unique equipment in individual footprints with stable IDs. Reject duplicate IDs.
- Support removing items and reusing empty slots.
- Preserve direct health, ammo and Energy pickups.

## Out of Scope

UI, live loot integration, equipment effects, rarity, extraction and death rules,
persistence and backend services.

## Acceptance Criteria

- [x] Inventory instances start empty and remain independent.
- [x] Adding and removing items preserves quantities across stack and capacity boundaries.
- [x] Invalid quantities, duplicate IDs and over-removal leave state unchanged.
- [x] Existing resource pickup tests pass unchanged.

## Validation

Test partial and full stacks, overflow, removal, slot reuse, unique identity
and isolation between inventories. Review example operations and resulting
slot contents with the user. No client changes are expected.

## Implementation Notes

Added src/game-core/inventory.ts and inventory.test.ts. Recorded the Phase 3 design and roadmap. No client or resource pickup changes.

## Completion Report

All 22 targeted inventory and loot tests and all 318 suite tests passed.
Both builds and strict TypeScript passed with existing Vite size warnings.

Review the 3×1 test fixture with stack limit 5. Starting with a boost
and seven kits gives [boost, 5, 2]. Remove the five, then add two kits
to get [boost, empty, 4]. Adding nine gives [boost, 5, 5] and returns
three unplaced. A 2×3 armor item also rotates to fill a 3×2 pack.
These are test values. The inventory screen is scheduled for INV-004.

## Human Approval

Approved on 2026-12-15 after confirming there were no interface changes to review.
