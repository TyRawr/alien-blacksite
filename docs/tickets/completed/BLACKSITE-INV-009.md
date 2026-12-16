# BLACKSITE-INV-009 — Credits, scrap and upgrade cores

## Status

Complete

## Dependencies

BLACKSITE-INV-008

## Objective and requirements

Track three resource balances and their expedition sources separately from secured funds.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Verify each source credits exactly once and pending balances remain distinct. Inspect reward feedback.
- [x] Relevant automated regressions pass and human review is recorded.

## Implementation and validation

Added resource balances, floor and source history, duplicate prevention and
provisional payouts in resources.ts, encounter.ts and gear-loot.ts.
Resource-display, HUD, backpack panel, main and index.html present gains,
balances and run totals. The inventory spec lists amounts and scope.

All 372 tests passed with four workers. Resource, expedition, HUD and client
regressions cover duplicate events, failed and repeated pickups, floor carry,
restart, separate funds and feedback. Both builds passed with chunk warnings.
Human review approved on 2026-12-16.

1. Open a crate with E. Check the HUD and Tab for 3 pending scrap and zero
   secured scrap. Taking the item should not pay another crate reward.
2. Explore a branch and clear a required room. Confirm 5 scrap and 25 credits
   respectively. Multi-wave clears also award one core.
3. Pick up rare or better loot, drop it and recover it. Check for one core total
   from that item. Confirm the lift preserves balances.
4. Extract and verify the results include 50 additional credits and one core.
   Restart and verify pending balances reset. Banking is deferred to INV-012.
