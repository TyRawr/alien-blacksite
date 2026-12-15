# BLACKSITE-INV-005 — Equipment slots and loadouts

## Status

Complete

## Dependencies

BLACKSITE-INV-004

## Objective and requirements

Connect ten equipment slots, four selectable weapons, switching, quick melee and ammunition rules to the HUD and controls.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Test slot restrictions, full packs, interrupted actions and ammo continuity. Play through swaps and quick melee.
- [x] Relevant automated regressions pass and human review is recorded.

## Completion report

Connected the ten equipment slots to the encounter. Added game-core/loadout.ts
and updated backpack, items, rarity, encounter, projectiles, loot and melee.
Updated main, input, backpack-panel, item-art, HUD, index.html and related
tests. Updated inventory and combat specs, roadmap links and project status.

All 345 tests passed with four workers, including full packs, all ten slot
restrictions, interrupted reloads, active item removal, independent magazines,
floor carry, input and HUD. Strict TypeScript and both builds passed with
existing Vite size warnings. Chromium verified equipping and switching
through all four slots, quick melee, Q, wheel, ammo continuity and fallback
after unequipping. Energy core size (1×1), switch duration (0.2 seconds)
and sidearm tuning are provisional. Passive modifiers await INV-008.

### Human review

1. Press Tab. Double-click the spare rifle and pistol. Equip the Energy core.
2. Resume and try 1–4, wheel and Q. Check the highlighted slot. Try a
   left-click strike in slot 4 and F while another slot is active.
3. Fire from slot 1, start a reload and switch to slot 2. Return to slot 1.
   The unfinished reload should have spent no rounds. Complete a reload
   and check the shared reserve. Slot 3 reloads from an unlimited reserve.
4. Remove the active weapon in Tab and verify fallback. Check that the
   next floor preserves the loadout and that restart restores starter gear.

Human approval on 2026-12-15 — “looks great, lets proceed”.
