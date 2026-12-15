# BLACKSITE-015: Combat HUD

## Status

Backlog

Phase 1A revision pending. Compare existing behavior with the revised requirements, implement gaps, run automated checks and obtain human validation.

Original build approved. The completion report covers only that build.

## Objective

Replace temporary debugging indicators with a coherent,
readable combat heads-up display including Energy and sprint status.

## Dependencies

- BLACKSITE-011
- BLACKSITE-012
- BLACKSITE-014

## Relevant Documentation

- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md

## Requirements

- Display current and maximum player health.
- Display current and maximum Energy.
- Display current magazine ammunition.
- Display reserve ammunition.
- Display the equipped weapon name.
- Display reload progress while reloading.
- Display clear feedback when ammunition is exhausted.
- Show Shift and a readable sprint status including depletion lockout.
- Display temporary controls or a concise control legend.
- Integrate the existing game-over overlay visually.
- Use a minimal industrial science-fiction visual style.
- Use existing UI technology or plain HTML/CSS.
- Keep the HUD separate from simulation state mutation.
- Avoid rendering updates for unrelated game entities.
- Ensure HUD layout adapts to browser resizing.
- Prevent noninteractive HUD elements from intercepting
  mouse aiming or firing input.
- Ensure interactive overlays consume their own input.
- Remove redundant debug indicators.
- Support high-contrast, readable text and bars.
- Do not communicate important states exclusively
  through color.

## Suggested Layout

Top left:
- Player health
- Energy

Bottom left:
- Weapon name
- Magazine and reserve ammunition
- Reload progress

Bottom right:
- Shift sprint control reminder

Center:
- Game-over and restart overlay

## Automated Tests

- HUD values reflect current simulation state.
- Health and energy values update correctly.
- Ammunition values update after firing and reloading.
- Reload indicator appears and disappears correctly.
- Sprint status matches idle, moving, insufficient Energy, depletion,
  release, focus loss and restart. Check configured maximum values.
- HUD resets correctly after encounter restart.

## Out of Scope

- React migration
- Mantine integration
- Inventory interface
- Minimap
- Skill tree
- Account interface
- Production visual assets

## Acceptance Criteria

- [ ] Health and energy are clearly visible.
- [ ] Magazine and reserve ammunition are visible.
- [ ] Reload progress is understandable.
- [ ] Sprint and required Shift release are clearly indicated.
- [ ] HUD does not obstruct normal aiming or firing.
- [ ] Browser resizing does not break the interface.
- [ ] Restart overlay remains functional.
- [ ] Existing tests and build pass.

## Human Validation

Pending for the revised design.

1. Run `npm run dev` and open the printed URL. Verify the initial
   100/100 health and energy bars, Assault rifle, 30 magazine rounds,
   120 reserve rounds and control legend.
2. Aim and fire through each panel, including its edges. Confirm the
   pointer remains in the game and the magazine decreases.
3. Press R after a few shots. Watch the countdown and bar, then verify
   the reserve transfer. Exhaust both counts and check Out of ammo.
4. Hold Shift at rest, then move until depleted. Verify the Energy bar,
   sprint status and release prompt. Release and check recovery.
   Switch tabs and verify no stale sprint indicator.
5. Check 1280×720, 600×400 and 320×640. Verify legibility, panel
   separation and an unobstructed view of the player.
6. Let enemies deplete health. Verify Game over and Restart work.
   Confirm initial values return and the restart click does not fire.

## Completion Report

BLACKSITE-011, 012 and 014 are approved. Plain HTML and CSS replace
the debug readouts. The HUD reads only player, energy, weapon and
ammunition state. It updates changed values and leaves pointer input
to the canvas. The existing modal and restart handler are retained.

### Files

- Added `src/hud.ts`, `src/hud.css` and `src/hud.test.ts`.
- Updated `index.html`, `src/main.ts`, `src/main.test.ts`,
  `src/game-core/projectiles.ts` and `src/game-core/encounter.ts`.
- Updated architecture, combat, bullet time, project status, roadmap
  and tickets BLACKSITE-014 and BLACKSITE-015.

### Automated validation

95 Vitest tests passed across 19 files. HUD tests cover health, energy,
ability status, weapon name, magazine, reserve, reload progress,
exhaustion and reset. The existing five-cycle restart test passes.
Strict TypeScript and Vite production build passed with the existing
bundle warning. The production HTML links the HUD stylesheet and the
compiled CSS includes pointer pass-through. No lint script is configured.

### Limitations and next ticket

No live browser runner was available. Simulated DOM tests do not
verify layout or pointer hit testing. The user approved
proceeding to BLACKSITE-016.
