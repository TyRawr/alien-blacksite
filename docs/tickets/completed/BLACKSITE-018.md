# BLACKSITE-018: Room Encounters and Enemy Spawn Waves

## Status

Complete

The revised behavior is implemented. Automated checks passed.

Original build approved. The completion report covers only that build.

## Objective

Introduce configurable multi-wave combat encounters
with explicit room completion conditions and fixed-step wave delays.

## Dependencies

- BLACKSITE-017
- BLACKSITE-010A

## Relevant Documentation

- docs/systems/ENERGY.md
- docs/ARCHITECTURE.md
- docs/systems/ENEMY_AI.md
- docs/systems/PROCEDURAL_GENERATION.md
- docs/systems/COMBAT.md

## Requirements

- Introduce typed encounter definitions.
- Each encounter should define:
  - Encounter identifier
  - Ordered enemy waves
  - Enemy archetypes and quantities
  - Valid spawn locations
  - Inter-wave delay
- Track encounter lifecycle:
  - NotStarted
  - Active
  - BetweenWaves
  - Cleared
- Keep the entry room free of enemies.
- Configure the standard combat room with two waves.
- Configure the final encounter room with three waves.
- Suggested initial enemy counts:
  - Standard room: 3 enemies, then 5 enemies
  - Final room: 4 enemies, then 6, then 8 enemies
- Make wave counts and enemy quantities configurable.
- Begin the encounter when the player enters its room.
- Spawn the next wave after all living enemies in the
  current wave are defeated and the delay completes.
- Use a configurable inter-wave delay of two seconds.
- Use ordinary active simulation time for wave delays.
- Spawn enemies only at valid navigable locations.
- Do not spawn enemies overlapping the player.
- Handle occupied spawn locations by deferring or
  selecting another valid spawn position.
- Do not spawn enemies inside obstacles.
- Temporarily close combat-room exits while an encounter
  is active.
- Render a clearly identifiable temporary door barrier.
- Use matching collision geometry for closed doors.
- Reopen doors after the final wave is defeated.
- Avoid trapping or clipping the player when doors close.
- Trigger the room-cleared event exactly once.
- Display current wave and remaining enemies in the HUD.
- Display a brief room-cleared notification.
- Reset all encounter state when restarting.

## Implementation Guidance

Activate an encounter only after the player has safely
entered the room.

Never close a door on the player or create a position
from which the player cannot escape.

Reuse existing enemy creation, AI, damage, and cleanup.

The spawn system should be data-driven so later enemy
archetypes do not require rewriting encounter logic.

## Automated Tests

- Encounters activate only once.
- Wave one spawns correctly.
- Later waves wait for all current enemies to die.
- At 60 Hz the default delay lasts 120 active ticks with or without
  sprint. Pause freezes the countdown.
- Invalid or occupied spawn locations are handled safely.
- Doors remain closed during active encounters.
- Doors reopen when all waves are completed.
- Room-cleared event occurs exactly once.
- Defeated gameplay does not spawn additional enemies.
- Restart resets encounter and wave state.

## Out of Scope

- Procedural encounter composition
- Difficulty budgets
- Elite enemies
- Bosses
- Enemy reinforcement from other rooms
- Complex spawn animations
- Persistent encounter rewards

## Acceptance Criteria

Checks reflect implementation and automated verification only.

- [x] Combat rooms contain multiple enemy waves.
- [x] Wave transitions occur automatically on the same schedule while sprinting.
- [x] Enemies spawn at valid locations.
- [x] Active combat rooms temporarily prevent exit.
- [x] Defeating all waves reopens the doors.
- [x] HUD displays wave and enemy information.
- [x] Cleared encounters cannot restart by reentry.
- [x] Player death stops additional spawning.
- [x] Existing tests and build pass.

## Human Validation

The user validated and approved enemy waves, gate behavior and wave timing.

1. Run `npm run dev` and open the printed URL without a room query.
   Confirm Entry is empty. From spawn hold S+D to move east past the
   lower cover, W+D to align with the opening, then S+D toward Combat.
2. Stop just inside the threshold and retreat with W+A. Cross fully.
   Verify two red barriers close without pushing the player. Walk and
   shoot toward the entrance. Both should stop at the barrier.
3. Check Wave 1/2 and three enemies. Aim with the mouse, hold left
   click to fire and press R to reload. Leave one alive for over two
   seconds. Kill it and check that both doors stay closed for two
   seconds before five enemies appear.
4. Clear wave two. Confirm a brief Room cleared message and both doors
   opening. Backtrack and return. Verify no new enemies or notification.
5. Use the east opening at (28, −4) to enter Final. Check one barrier
   and waves of four, six and eight. Sprint during one countdown and walk during
   the other. Verify both last two active seconds. Pause mid-delay
   and confirm it resumes without a jump. Clear the room, leave and return without a new wave.
6. Refresh, enter Combat and let enemies kill the player. Confirm
   gameplay freezes. Click Restart. Check empty Entry, full resources,
   no barriers or wave text and a fresh first wave on entering Combat.

## Phase 1A revision review

Combat spawns 3 then 5 enemies. Final spawns 4, 6 then 8. The shared
fixed tick drives the two-second delay. Tests cover pause, sprint,
spawn clearance, gate collision, HUD counts, death, one-time clearance
and reset. BLACKSITE-010A also passed human review.

No gameplay changes were needed. Updated this ticket, project status,
roadmap and combat documentation. All 147 tests in 24 files, strict
TypeScript and an in-memory Vite production build passed. The review
used source and headless tests. Human approval is recorded above.
See the [handoff](../../PROJECT_STATUS.md) for the next ticket.

## Completion Report

Implemented typed waves, safe lockdown, scaled intermissions, HUD
feedback, once-only clearance and restart. BLACKSITE-017 was approved.
BLACKSITE-010A damage response is implemented and covered by tests.
Its separate human review remains pending.

The existing global registry and room groups still own enemy lifetime.
A separate phase distinguishes an intermission from completion. The
renderer and simulation share gate geometry. Room templates own spawn
slots so translation, validation and navigation remain reusable.

### Files

- Created `src/game-core/waves.ts` and `src/game-core/waves.test.ts`.
- Modified under `src/game-core/` the files `encounter.ts`, `enemies.ts`,
  `room.ts`, `templates.ts`, `time.ts`, `bullet-time.ts`, `facility.test.ts`
  and `templates.test.ts`.
- Modified `index.html`, `src/main.ts`, `src/main.test.ts`, `src/hud.ts`,
  `src/hud.css`, `src/hud.test.ts` and `src/renderer/scene.ts`.
- Updated architecture, project status, roadmap, Combat, Bullet Time,
  Enemy AI, Procedural Generation and tickets 017 and 018.

### Automated validation

All 128 tests in 22 files passed with `npm test`. Strict
`node_modules/.bin/tsc --noEmit` and `npm run build` passed.
`npm run --if-present lint` found no lint script. Coverage includes
both rooms, deferred spawns, scaled delays, collision, HUD, reentry,
one callback per room, defeat and repeated restarts.

### Limitations

Only Crawlers are configured. Ammo remains finite across rooms.
Browser appearance and difficulty need human review. Vite still
warns about the main chunk exceeding 500 kB. No automated regressions
observed. Approved to proceed to BLACKSITE-019.
