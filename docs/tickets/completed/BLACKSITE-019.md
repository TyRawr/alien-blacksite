# BLACKSITE-019: Basic Loot Drops and Pickups

## Status

Complete

The revised behavior is implemented. Automated checks passed.

Original build approved. The completion report covers only that build.

## Objective

Introduce basic resource drops that reward combat
and support survival across multiple rooms, including Energy for sprint.

## Dependencies

- BLACKSITE-012
- BLACKSITE-014
- BLACKSITE-017
- BLACKSITE-018

## Relevant Documentation

- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/systems/INVENTORY.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md

## Requirements

- Introduce typed loot definitions and pickup instances.
- Support three initial pickup types:
  - Health
  - Reserve ammunition
  - Energy
- Suggested initial pickup values:
  - Health: 25
  - Ammunition: 30 rounds
  - Energy: 25
- Introduce a configurable enemy loot table.
- Suggested initial drop probabilities:
  - No drop: 60 percent
  - Ammunition: 20 percent
  - Health: 12 percent
  - Energy: 8 percent
- Generate at most one resource pickup per enemy death.
- Route random selection through a testable random source.
- Do not couple random selection to rendering.
- Spawn pickups near the defeated enemy's position.
- Ensure pickups appear at valid navigable locations.
- Use recognizable primitive meshes and icons.
- Make pickup types distinguishable beyond color alone.
- Collect pickups automatically within a configurable
  player proximity radius.
- Suggested pickup radius: 0.8 world units.
- Clamp health and energy to their maximum values.
- Add ammunition to the existing reserve.
- Introduce a configurable maximum reserve ammunition.
- Suggested reserve ammunition limit: 240.
- Do not consume a pickup when its resource is full.
- Prevent duplicate collection.
- Remove collected pickups from simulation and rendering.
- Keep uncollected pickups available when revisiting rooms.
- Prevent pickups from being collected after player death.
- Clear all pickups on expedition restart.
- Provide concise pickup feedback in the HUD.

## Implementation Guidance

Loot pickup behavior should use existing health,
ammunition, and Energy systems.

Do not introduce an inventory system for consumables yet.

Use instant resource pickups as the simplest meaningful
reward loop for Phase 1.

Inject or otherwise control random values in automated
tests so drop behavior can be validated deterministically.

## Automated Tests

- Enemy death produces at most one eligible drop.
- Loot selection respects configured probability ranges.
- Pickups cannot be collected twice.
- Health cannot exceed maximum health.
- Energy gains clamp to the configured maximum. Test partial and
  full capacity, unchanged recovery delay and depletion lockout.
- Ammunition cannot exceed reserve capacity.
- Full resources do not consume pickups.
- Pickups persist during room revisits.
- Dead players cannot collect pickups.
- Restart clears all pickup instances.

## Out of Scope

- Persistent equipment
- Weapon drops
- Item rarity
- Inventory slots
- Loot containers
- Crafting
- Permanent currency
- Loot extraction

## Acceptance Criteria

Checks reflect implementation and automated verification only.

- [x] Defeated enemies sometimes produce loot.
- [x] Pickup types are visually distinguishable.
- [x] Walking over loot restores the relevant resource.
- [x] Resource limits are enforced. Energy pickups preserve sprint lockout.
- [x] Pickups cannot be collected repeatedly.
- [x] Uncollected pickups persist across room visits.
- [x] Restart clears existing loot.
- [x] Existing tests and build pass.

## Human Validation

The user validated and approved resource pickups and Energy integration.

1. Run `npm run dev` and open the printed URL without a room query.
   Enter Combat and defeat Crawlers. Continue into Final or repeat
   runs as needed because drop types are random.
2. At full health walk over a green cross. Verify it remains. Take
   damage, approach again and check for up to 25 HP and brief feedback.
3. Fire and reload with R. Approach three amber rounds and verify up
   to 30 reserve rounds, no magazine change and a reserve cap of 240.
4. Move with Shift held to spend Energy. Walk over a cyan bolt and verify a gain
   of up to 25 with a maximum of 100. Check that a full bar leaves
   the bolt in place and collection after depletion still requires a
   fresh Shift press.
5. Walk back across a collected item. Verify no second gain. Leave a
   different pickup behind, clear the room, backtrack and return to
   check that it remains available.
6. Leave loot behind, die and click Restart. Return to the same spot
   before killing another enemy and check that the old pickup is gone.

## Phase 1A revision review

Health, reserve ammunition and Energy use distinct icons and apply
directly on proximity. Tests cover drop probabilities, resource limits,
full resources, one-time collection, recovery delay, depletion lockout,
room persistence, death, reset and removal of rendered icons.

No gameplay changes were needed. Updated this ticket, project status,
roadmap and combat documentation. All 147 tests in 24 files, strict
TypeScript and an in-memory Vite production build passed. The review
used source and headless tests. Human approval is recorded above.
See the [handoff](../../PROJECT_STATUS.md) for the next ticket.

## Completion Report

Implemented automatic resource pickups and HUD feedback. All four
dependencies are approved. The existing enemy death callback supplies
one roll per death. Room navigation validates placement. The expedition
owns the pickup set, so room changes preserve it and restart clears it.
Existing resource state remains authoritative. No inventory or new
dependency was introduced.

### Files

- Created `src/game-core/loot.ts`, `src/game-core/loot.test.ts`,
  `src/renderer/pickups.ts` and `src/renderer/pickups.test.ts`.
- Modified `src/game-core/encounter.ts`, `src/game-core/projectiles.ts`,
  `src/main.ts`, `src/main.test.ts`, `src/hud.ts`, `src/hud.test.ts`,
  `src/hud.css` and `index.html`.
- Updated architecture, project status, roadmap, Combat, Bullet Time,
  Inventory and tickets 018 and 019.

### Automated validation

`npm test` passed all 145 tests in 24 files, including controlled
probability boundaries, single collection, caps, full resources,
revisits, defeat, restart, feedback and headless icon lifecycle.
`node_modules/.bin/tsc --noEmit` and `npm run build` passed.
`npm run --if-present lint` found no configured script.

### Limitations and next ticket

The latest pickup replaces earlier HUD feedback. Invalid death
positions produce no pickup. Random drops can require multiple runs
to see all types. No automated regressions observed. Vite retains its
main chunk warning above 500 kB. Approved to proceed to BLACKSITE-020.
