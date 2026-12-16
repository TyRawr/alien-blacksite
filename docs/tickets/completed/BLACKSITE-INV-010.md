# BLACKSITE-INV-010 — Selling, dismantling and upgrading

## Status

Complete

## Dependencies

BLACKSITE-INV-009

## Objective and requirements

Implement session market purchases, sales, salvage and workshop upgrades using configurable costs.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Test insufficient funds, invalid items and full packs. Review displayed costs and resulting balances.
- [x] Relevant automated regressions pass and human review is recorded.

## Implementation and validation

Added session transactions, prices and deployment copies in market.ts.
Backpack, inventory, rarity, encounter and loadout support upgrades and
secured kit reuse. The report opens market-panel.ts via main.ts and
index.html. Backpack styles and inspection show pricing and upgrade levels.
See the inventory spec for provisional costs and legendary salvage.

All 376 tests passed with four workers. Market regressions cover displayed
prices, insufficient balances, invalid IDs, equipped gear, attached items,
full packs, repeated sales and salvage, upgrade limits and restart isolation.
Both builds passed with existing chunk warnings. UI review passed. Final ticket approval received on 2026-12-16.

1. Finish a run and open Market & Workshop. Try buying at zero credits.
2. Sell the spare epic rifle for 48 credits. Buy a common helmet for 20
   and check the remaining 28 credits.
3. Dismantle the legendary pistol for 10 scrap and one core. Upgrade a
   helmet twice. Verify 4 scrap remain and the third level is blocked.
4. Dismantle a common spare for 2 scrap and finish the upgrade. Check the
   cap, zero scrap and zero cores. Restart and inspect the level 3 helmet.
   Confirm sold items stay gone and pending earnings were never spent.

## UI review

The missing button report came from an older version. The current report
places Market & Workshop below the outcome and lets statistics scroll.
All 376 tests and both builds passed after the change. The user confirmed
the UI looks good. Balance and economy questions are deferred to INV-013.
