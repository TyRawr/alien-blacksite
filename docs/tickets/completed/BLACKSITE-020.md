# BLACKSITE-020: Expedition Victory and Restart

## Status

Complete

The revised behavior is implemented. Automated checks passed.

The original report below predates approval of the revised expedition.

## Objective

Complete the Phase 1 gameplay loop by introducing an
expedition completion condition, results interface,
and reusable expedition restart flow with sprint statistics.

## Dependencies

- BLACKSITE-011
- BLACKSITE-015
- BLACKSITE-017
- BLACKSITE-018
- BLACKSITE-019

## Relevant Documentation

- docs/systems/ENERGY.md
- AGENTS.md
- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/PROJECT_STATUS.md
- docs/ROADMAP.md
- docs/systems/COMBAT.md
- docs/systems/PROCEDURAL_GENERATION.md

## Requirements

- Extend the existing game lifecycle with a Victorious
  state.
- Define an extraction location in the final room.
- Make extraction visually distinguishable.
- Keep extraction unavailable until all mandatory
  encounters have been completed.
- Display extraction availability in the HUD.
- Allow the player to activate extraction using E
  while within the designated extraction radius.
- Prevent extraction while defeated.
- Transition to Victorious exactly once after a valid
  extraction.
- Stop combat simulation upon successful extraction.
- Display an expedition results overlay.
- Track and display:
  - Expedition outcome
  - Elapsed active gameplay time
  - Enemies defeated
  - Shots fired
  - Successful projectile hits
  - Damage taken
  - Rooms cleared
  - Sprint duration
  - Sprint distance (optional)
  - Resource pickups collected
- Use shared active simulation time for elapsed time
  and sprint duration. Count only moving sprint ticks. Optional distance
  sums actual post-collision movement during those ticks.
- Track statistics from existing gameplay events or
  authoritative state transitions.
- Do not count duplicate death, hit, or pickup events.
- Include a Restart Expedition button.
- Reuse the existing reset lifecycle.
- Restart must reset:
  - Player state
  - Enemy state
  - Room state
  - Encounter state
  - Door state
  - Projectiles
  - Pickups
  - Statistics
  - Energy, recovery delay, sprint state and held input
  - Extraction availability
- Preserve existing death and game-over behavior.
- Ensure victory and defeat overlays are mutually exclusive.
- Update all relevant project and system documentation.
- Document any known prototype limitations.

## Phase 1 Integration Validation

Verify the complete loop:

1. Start in the entry room.
2. Enter the first combat room.
3. Complete both enemy waves.
4. Collect resource pickups.
5. Continue into the final room.
6. Complete all remaining enemy waves.
7. Activate extraction.
8. Review expedition results.
9. Restart the expedition.

Also verify the equivalent defeat and restart flow.

## Automated Tests

- Extraction is initially unavailable.
- Incomplete encounters prevent extraction.
- Completed mandatory encounters enable extraction.
- Extraction requires valid player proximity and input.
- Successful extraction transitions to Victorious once.
- Defeated players cannot extract.
- Statistics update from valid gameplay events. Compare sprint duration
  across frame rates. Exclude walking, idle Shift, fully blocked ticks,
  pause, defeat and victory. Check reset and optional distance if shown.
- Duplicate events do not inflate statistics.
- Restart clears statistics and all expedition state.
- Existing combat and navigation tests continue to pass.

## Out of Scope

- Procedural generation
- Persistent character experience
- Persistent rewards
- Supabase
- Authentication
- Subscriptions
- Leaderboards
- Boss encounters
- Advanced inventory

## Acceptance Criteria

Checks reflect implementation and automated verification only.

- [x] All three rooms form a complete playable expedition.
- [x] Extraction unlocks after mandatory encounters.
- [x] Successful extraction produces a victory overlay.
- [x] Expedition statistics are accurate, including active sprint duration.
- [x] Defeat and victory remain distinct outcomes.
- [x] Restart works after either outcome.
- [x] Multiple complete expeditions can be played
      without refreshing the browser.
- [x] All automated tests and production build pass.
- [x] Architecture documentation reflects implementation.
- [x] Phase 1 is awaiting final human validation.

## Human Validation

The user validated and approved expedition results, extraction and restart.
The user confirmed at least three successful expeditions and one defeat,
including sprint timing and repeated restarts.

Headless runs do not count as human playthroughs.

Complete at least three full successful expeditions.

Complete at least one expedition ending in defeat.

Verify combat, sprinting, Energy, ammunition, collision,
room transitions, loot, and extraction throughout.

In a run, sprint for a timed interval on open ground. Compare the
report against that interval. Hold Shift at rest and pause to verify
neither adds sprint seconds. Check the same metric after defeat.
Verify full Energy, no held sprint and zero statistics on restart.

Observe performance across repeated restarts.

Evaluate whether the game is enjoyable enough to
justify expanding into procedural generation.

Do not mark Phase 1 complete until human validation
has occurred.

## Phase 1A revision review

The main-loop test exercised three controlled victories and five
defeats with restarts. It checked extraction, distinct outcomes, frozen
results and reset. Additional checks at 30, 60 and 120 fps confirmed
equal sprint duration for the same movement and excluded idle Shift,
blocked movement, pause and walking. Restart reset the counter.
Controlled runs do not establish human playability or performance.
Use the current sprint checklist above. Bullet time in the original
completion report is historical.

No gameplay changes were needed. Updated this ticket, project status,
roadmap and combat documentation. All 147 tests in 24 files, strict
TypeScript and an in-memory Vite production build passed. The review
used source and headless tests. Human approval is recorded above.
See the [handoff](../../PROJECT_STATUS.md) for the next ticket.

## Completion Report

### Implementation

All dependencies are approved. Final has a validated extraction pad,
a HUD prompt and an E action. All scripted rooms must be Cleared.
The existing lifecycle now guards both terminal outcomes against focus
changes. A single results dialog and restart handler serve both.
Simulation events supply counters and unscaled active ticks supply
durations. Restart rebuilds mutable state without replacing the scene.

### Files modified

- `index.html`, `src/main.ts`, `src/main.test.ts`, `src/input.ts`,
  `src/hud.ts`, `src/hud.css` and `src/renderer/scene.ts`.
- Under `src/game-core/`, `encounter.ts`, `encounter.test.ts`, `loot.ts`,
  `loot.test.ts`, `projectiles.ts`, `room.ts`, `templates.ts` and
  `validate-room.ts`.
- Architecture, project status, roadmap, Combat, Procedural Generation
  and tickets 019 and 020. No new files or dependencies.

### Automated validation

All 148 tests across 24 files passed with `npm test`. Strict
`node_modules/.bin/tsc --noEmit` and `npm run build` passed.
`npm run --if-present lint` found no configured lint script.

The headless application test runs five defeats and three victories
with restarts in one scene. Successful runs control enemy movement,
target positions and drops while exercising traversal, all five waves,
firing, reloads, pickups, extraction input, results and reset. Separate
tests cover paused and unscaled timing, lethal damage, locked pads,
travel hits and terminal state guards.

### Browser checklist

1. Run `npm run dev` and open the printed URL without a room query.
   Confirm empty Entry, full resources and locked extraction.
2. Use WASD to reach Combat. Check cover and closed doors. Aim with
   the mouse, fire with left click, reload with R and hold Shift for
   bullet time. Clear waves of 3 and 5 and collect available drops.
3. Enter Final. Find the gray ring with two chevrons on its east
   side. Try E there before completing waves of 4, 6 and 8.
4. After the last kill check for a mint ring and ready HUD. Try E
   outside the ring. Walk inside and press E again. Verify frozen
   play and a single Victory report with 26 kills, two cleared rooms
   and plausible time, shots, hits, damage, bullet time and pickups.
5. Switch tabs and return. Confirm results remain. Click Restart
   Expedition and verify fresh Entry, resources, doors, enemies,
   pickups and locked extraction. Repeat for three wins without refresh.
6. Let Crawlers defeat you on another run. Check Game over, frozen
   play and no extraction. Restart. Compare responsiveness across
   runs and assess whether combat is enjoyable enough for Phase 2.

### Limitations and next step

The facility and encounters are fixed. Rewards and results do not
persist. Vite still warns about the main chunk above 500 kB. No
automated regressions observed. Phase 1 remains open pending human
validation. Decide on Phase 2 only after that review.
