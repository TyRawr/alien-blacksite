# BLACKSITE-INV-007 — Weapon customization and attachments

## Status

Complete

## Dependencies

BLACKSITE-INV-006

## Objective and requirements

Support compatible attachment slots, installation, removal and inspection of equipped items.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Verify incompatible items and blocked transfers leave both items intact. Review the customization UI.
- [x] Relevant automated regressions pass and human review is recorded.

## Approved outcome

Human approval recorded on 2026-12-15 for INV-007 and its six revisions.
The user requested completion and a single session checkpoint. The review
steps below remain as regression scenarios.

- Customize works on equipped and packed gear. Drag a loose attachment onto
  a compatible host, slot or item image. Drag it back to remove it. Blocked
  transfers preserve both items, including rolls and instance IDs.
- Inspection scrolls independently with item actions pinned below the details.
  The grid stays in place during hover, selection and comparison.
- Drag between the grid and equipment rail to equip, swap or place gear.
  R rotates and Esc cancels. Green marks open slots and red rejects a drop.
  Amber previews equipment swaps but blocks occupied attachment slots.
- Drop beside Rotate and release outside the inventory window both leave the
  entire stack or equipped item on the current floor. A release in unused
  space inside the window cancels. Discard still requires confirmation and
  permanently deletes the item. These rules supersede earlier outside-grid
  cancellation behavior.
- E recovers dropped items. Identity, attachments and magazine counts survive
  recovery. Partial stack pickups leave only the remainder. Recovering a
  player drop does not count as a new find.

Stat bonuses remain inactive until INV-008. The starter phase chip and
slot choices remain provisional.

## Completion report

Added src/customization.ts and updated backpack-panel.ts, backpack.css,
item-art.ts and game-core items, inventory and backpack. Updated backpack
and loadout tests, the inventory spec, roadmap links and project status.

The starter phase chip occupies a previously free cell. Updated the rotation
test to check that cell is blocked and the adjacent destination works.
All 355 tests passed, including incompatible and occupied slots, stale
selections, full-pack removal, swaps, sorting and floor transfer. Strict
TypeScript and both builds passed with the existing Vite size warnings.
Chromium verified installation, removal, blocked discard, incompatibility,
re-equipping and navigation. Reviewed 1280×800 and 800×600 layouts.

### Human review steps

1. Press Tab and select Customize beside Primary I. Inspect the two starter
   attachments, install them and return with Esc.
2. Move the customized item into the pack, sort and re-equip. Confirm both
   installed items retain their IDs and rolls. Remove them to recover space
   in the customization slots.
3. Equip the sidearm, open Customize and confirm the chip is incompatible.

Slot choices and the starter-only phase chip are provisional. Item rolls
are visible. Gameplay modifiers are scheduled for INV-008.

## Authorized revision — drag and drop

Directly install loose attachments on backpack and equipped weapons.
Indicate compatible open slots in green, incompatible targets in red and
occupied slots in amber. Preserve original positions and contents on
invalid drops. Retain Customize for inspection and removal.

### Revision report

Updated src/backpack-panel.ts, src/backpack.css, src/customization.ts and
src/game-core/{backpack,inventory,backpack.test}.ts. The preview and
installation share compatibility checks. Packed hosts retain their
anchor and rotation. Customize now also supports packed items. Updated
the inventory spec and handoff.

All 357 tests, strict TypeScript and both builds passed with existing
Vite size warnings. Chromium verified both panels, edge targeting,
incompatible and occupied drops, plus packed removal. The occupied case
used a second optic in a browser fixture.

### Revision review steps

1. Press Tab. Drag the phase chip over the pistol, then release. Check the
   red highlight and unchanged grid. Drag it to a green target instead.
2. Drop the optic on the other rifle. Inspect both items. Right-click the
   packed rifle and choose Customize to remove its attachment.
3. With a second matching attachment, check that an occupied slot shows
   amber and refuses replacement. Bonuses still await INV-008.

## Authorized revision — customization view

Extend attachment drag and drop to the right-hand backpack list in
Customize. Keep the existing button controls and drop feedback.

### Customization drag report

Updated src/customization.ts, src/backpack-panel.ts, src/backpack.css and
the inventory spec. Added src/customization.test.ts. Chromium verified
slot and image drops, returning an attachment, wrong-slot rejection,
Esc cancellation, buttons and packed customization. Regression tests
also cover occupied slots, outside drops and a full backpack.

All 359 tests, strict TypeScript and both builds passed after a test fixture
type correction. Existing Vite size warnings remain.

### Customization review steps

1. Press Tab and open Customize beside Primary I. Drag the right-hand
   phase chip onto the chip slot. Drag the optic onto the large image.
2. Drag an installed card back into the right-hand list. Try a wrong slot
   and cancel another drag with Esc. Confirm the buttons still work.

## Authorized revision — stable inspection layout

Prevent changing inspection content from moving the inventory under the
pointer. Preserve details and access to item actions.

### Inspection layout report

Updated src/backpack.css and src/backpack-panel.ts. The grid and equipment
set the desktop row height. Inspection details scroll independently and
start at the top for a different item. Compact action buttons stay below
the scrolling content. Customize columns scroll separately. Reserved one
line for status messages after measuring a small shift on install.

Chromium verified identical grid bounds across hover, Shift comparison,
selection and detail scrolling at 1280×800, 1024×720, 800×600 and 390×844.
Customize dialog bounds stayed unchanged on install and removal at the
three desktop sizes. All 359 tests, strict TypeScript and both builds
passed with existing Vite size warnings.

### Layout review steps

Hover between scrap and a high-rarity item, Shift-compare, then select
the item. Check that the grid stays under the cursor and actions remain
visible as you scroll long details. Check Customize after an install.

## Authorized revision — drag to equip

Allow a weapon in the main backpack grid to be dragged onto the chosen
equipment slot, including the starter epic rifle onto empty Primary II.
Preserve normal grid movement and attachment drops.

### Drag-to-equip report

Updated src/backpack-panel.ts, src/game-core/backpack.test.ts and the
inventory spec. Reused slot compatibility and transfer rules for all
equippable gear. Empty slots show green, swaps amber and invalid targets
red. Chromium verified Primary II, HUD selection with 2, rejection,
Esc cancellation, an attachment drop and a Primary I swap retaining
the installed attachment.

All 360 tests, strict TypeScript and both builds passed with existing
Vite size warnings.

### Drag-to-equip review steps

Press Tab, drag the purple rifle onto Primary II and check that Primary I
is unchanged. Resume and press 2 to verify selection.

## Authorized revision — drag to unequip

Drag an equipped item from the left rail onto the main backpack grid.
Place it at the highlighted footprint and preserve equipment on a blocked
or cancelled drop.

### Drag-to-unequip report

Updated src/backpack-panel.ts, src/backpack.css, game-core inventory and
backpack, backpack and loadout tests, inventory spec and handoff. Directed
placement shares validation with the footprint preview. The equipment slot
clears only after the backpack accepts the item.

Chromium verified Primary II to the lower-right grid edge, blocked and
out-of-grid drops, Esc, rotation, double-click, re-equipping and attachment
retention. Tests cover directed placement, unchanged invalid transfers,
duplicate release and magazine continuity.

All 362 tests, strict TypeScript and both builds passed with existing
Vite size warnings.

### Drag-to-unequip review steps

In Tab, drag the purple rifle from Primary II back to an open grid area.
Check that it lands on the preview. Try R during a drag and Esc to cancel.

## Authorized revision — recoverable ground drops

Add Drop beside Rotate and support releasing a dragged inventory item
outside the inventory window. Preserve the item as collectible ground loot.

### Ground drop report

Updated src/backpack-panel.ts, src/backpack.css, src/main.ts, game-core
encounter and gear-loot, gear-loot and loadout tests, inventory spec and
handoff. Drop and outside release move a whole stack or intact item to a
clear nearby spot on the current floor. Discard remains permanent. Partial
stack recovery now retains only the unplaced remainder. Recollecting a
player drop does not increase pickup stats.

Chromium verified Drop beside Rotate, release outside the window from
the grid and rail, empty space inside, Esc, E recovery and hold-to-equip.
Automated tests cover blocked ground, stack conservation, separate drop
positions, item identity, attachments, ammo and pickup counts.

All 365 tests, strict TypeScript and both builds passed with existing
Vite size warnings.

### Ground drop review steps

Select a backpack item and click Drop beside Rotate. Resume and press E
to recover it. Try dragging a stack outside the dialog, cancel with Esc,
then release outside on a second attempt and check the recovered count.
