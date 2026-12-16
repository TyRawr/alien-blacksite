# BLACKSITE-INV-011 — Stash and expedition preparation

## Status

Complete

## Dependencies

BLACKSITE-INV-010

## Objective and requirements

Create the session stash and preparation menu with loadout transfers and deployment.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Check round trips preserve IDs and attributes. Deploy with selected gear and verify session isolation.
- [x] Relevant automated regressions pass and human review is recorded.

## Implementation and validation

Added preparation.ts and preparation-panel.ts, with session integration in
market, loadout, encounter and main. Updated index.html, backpack.css, README
and the inventory spec. The 8×6 stash size is provisional. Session storage
lasts until reload. Outcome banking remains scheduled for INV-012.

All 379 tests passed with four workers. The new preparation and client tests
cover pause and deployment, stash round trips with attachments and upgrades,
full containers, partial stacks, starting weapon selection and isolated
session state. Both builds passed with chunk size warnings. Browser review
is pending.

1. Move the spare rifle to the stash and back. Compare ID and attributes.
2. Equip the pistol and Energy core. Choose Start with on the pistol. Leave
   another item in the stash and deploy. Check the pistol, 110 Energy and
   backpack contents.
3. After the run choose Prepare Expedition. Verify the stored item remains,
   try the market and redeploy. Check quick restart from the report.
4. Open a fresh tab and verify it has the default kit and an empty stash.

## Preparation grid revision

The raid and preparation panels share pack-grid.ts and placement styles.
Drag between the backpack and Loadout in either direction. Compatible occupied
slots swap gear. Rotate with R or select a rectangular item and click Rotate.
Deployment preserves stack positions and equipment orientation through
inventory.ts and market.ts. Stash transfers still use buttons.

All 382 tests and both builds passed. Simulated pointer tests cover moves,
swaps, rotated returns, blocked and outside drops, and deployment layout.
Browser review pending. Try each direction, press R while dragging, cancel
with Esc, then compare the deployed Tab grid to preparation.

## Stash grid and backpack equipment revision

This revision supersedes the empty 8×6 stash and button-only stash transfers.
Preparation now splits the loadout and worn pack from a 12×14 stash. The
stash starts with a 10×7 Cargo Pack. The Field Pack remains 8×6. Shared grid,
preparation panel, item art, backpack, inventory and market deployment now
support both sizes. Sizes and the included spare pack are provisional.

All 384 tests passed with four workers and both builds passed with chunk
warnings. Tests include direct transfers, rotated gear, stack locations,
deploying a larger pack and rejecting a smaller one without item loss.
Browser review pending. Drag between both grids and Loadout. Equip the spare
pack from the stash and check the deployed grid. Test a blocked swap by
placing an item in the outer columns before switching back to the Field Pack.

## Grid sizing revision

Shared CSS now sets one square cell size per viewport for both backpacks
and the stash, including the raid panel. Spare space remains between columns.
All 384 tests and both builds passed. Visually compare the two bags and
stash at the same window size during browser validation.

Human review approved the complete ticket and grid revisions on 2026-12-16.
