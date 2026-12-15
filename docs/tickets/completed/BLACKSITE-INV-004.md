# BLACKSITE-INV-004 — Backpack UI and item interactions

## Status

Complete

## Dependencies

BLACKSITE-INV-003

## Objective and requirements

Build the paused Tab inventory with drag, rotate, sort, inspect, compare and context actions. Provide equipment and detail panels.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Test layout conservation and frozen simulation. Check controls, readability and resume without stray input.
- [x] Relevant automated regressions pass and human review is recorded.

## Completion report

Added the paused inventory dialog, original SVG icons and responsive panels
in index.html, src/backpack-panel.ts, src/backpack.css and src/item-art.ts.
Updated src/main.ts and src/input.ts for pause, focus, input clearing and
restart. Added src/game-core/backpack.ts and extended inventory.ts for
transfers, placement previews and atomic sorting. Updated corresponding
tests, main.test.ts, the roadmap, inventory spec and project handoff.

All 337 tests passed with four workers. Strict TypeScript and the production
build passed with the existing Vite size warning. Chromium identified a
pointer capture issue with double-click. Fixed and verified double-click,
Shift-click, comparison, context equip, sorting, drag rotation and pause.
Checked 1280×800, 1024×720, 800×600 and narrow layout at 390×800.
Small screens use vertical scrolling. Temporary browser tools were installed
under ignored node_modules only.

### Human review

1. While moving, open Tab. Confirm gameplay freezes and the three panels
   are readable. Hover the epic rifle and hold Shift to compare bonuses.
2. Drag the pistol into open space, press R during the drag and release.
   Try a blocked placement and sort. Confirm quantities and rolls survive.
3. Double-click to equip and Shift-click to return gear. Right-click for
   slot choices. Cancel a discard. Close with Esc or Tab and check for
   stray movement, reloads or shots. Esc in play also pauses.
4. Reopen to check the layout. Starter gear resets on expedition restart.

The temporary starter set makes the UI testable before gear drops.
Equipment changes affect only this inventory. Combat loadouts, drops and
stat effects are scheduled for INV-005, INV-006 and INV-008 respectively.

Human approval on 2026-12-15 — “looks good, proceed”.
