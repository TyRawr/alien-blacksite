# BLACKSITE-INV-006 — Equipment drops and supply crates

## Status

Complete

## Dependencies

BLACKSITE-INV-005

## Objective and requirements

Add collectible gear to encounters, optional rooms and crates. Support highlighting, collecting and equipping in range.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Check full packs, overlapping prompts, required objectives and one-time collection. Play both floors.
- [x] Relevant automated regressions pass and human review is recorded.

## Completion report

Added src/game-core/gear-loot.ts and src/renderer/gear.ts. Updated backpack,
encounter, main, input, HUD, index.html, gear-loot, population, input and
main tests. Updated the inventory spec, roadmap links and project handoff.

All 352 tests passed, including a two-floor automated run with both crates,
required encounters, lift and extraction. Tests cover full packs, direct
equip, cancellation, cursor priority, blocked reach, overlap and one-time
collection. The fixed-map run now accounts for one gear pickup in addition
to seven resource pickups. Strict TypeScript and both builds passed with
the existing size warnings. Chromium confirmed the seed 3 crate, collecting
and equipping its uncommon vest. The browser check was corrected to match
uppercase prompt text before rerunning.

### Human review

1. Start ?seed=3. Open the cyan crate with E. Tap E to collect the vest and
   inspect it in Tab. Restart and hold E on the revealed vest to equip.
2. Hold Alt near drops and aim between them. Check the highlight and E
   prompt. Try an optional room and confirm the original resource remains.
3. Clear required rooms, use the lift and check the backpack on floor two.
   Open its crate, then finish the expedition. Confirm E prioritizes a ready
   objective and collected loot cannot be claimed twice.

Retained the starter loadout. One crate per floor, 20% drop chance, 1.8-unit
interaction range, 8-unit highlight range and half-second hold are provisional.
Attachments can be collected. Installation and stat effects remain later work.

Human approval on 2026-12-15 — “looks good so far, lets continue with 007”.
