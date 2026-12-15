# BLACKSITE-017: Connect Three Playable Rooms

## Status

Complete

The revised behavior is implemented. Automated checks passed.

Original build approved. The completion report covers only that build.

## Objective

Create a fixed three-room facility that the player can
explore continuously using connected modular rooms while retaining Energy.

## Dependencies

- BLACKSITE-016

## Relevant Documentation

- docs/systems/ENERGY.md
- docs/ARCHITECTURE.md
- docs/systems/PROCEDURAL_GENERATION.md
- docs/systems/ENEMY_AI.md
- docs/systems/COMBAT.md

## Requirements

- Instantiate the three existing room templates.
- Assign each room instance a stable identifier.
- Connect rooms in the following sequence:
  - Entry room
  - Combat room
  - Final encounter room
- Align compatible door sockets.
- Ensure connected doorways are physically traversable.
- Remove collision geometry from valid door openings.
- Prevent players from leaving the facility through
  unconnected boundaries.
- Use continuous world-space movement between rooms.
- Do not require teleportation or page transitions.
- Maintain smooth camera tracking during traversal.
- Track the player's current room.
- Track rooms that have been visited.
- Maintain room-specific encounter state.
- Spawn enemies when the player first enters their
  assigned combat room.
- Do not spawn enemies repeatedly when revisiting rooms.
- Keep cleared rooms cleared.
- Preserve player health, ammunition, and Energy
  when moving between rooms. Preserve the recovery delay, sprint
  input and depletion lockout without restarting timers.
- Support backtracking through connected rooms.
- Prevent active enemies from navigating outside their
  assigned room for this milestone.
- Prevent attacks through closed boundaries.
- Clearly define projectile behavior through open doors.
- Display the current room identifier in the HUD.
- Reset all rooms and encounter state on restart.

## Implementation Guidance

A small fixed facility may remain fully loaded in memory.

Do not implement asynchronous room streaming or a
complex scene management framework.

Use room instances and explicit connections that can
later be generated procedurally.

Keep encounter state separate from reusable room
template data.

If projectiles pass through open doorways, ensure
destination-room geometry and enemy collisions remain
correct. Otherwise, document and consistently enforce
an explicit prototype limitation.

## Automated Tests

- All three rooms are connected.
- Connected room geometry does not improperly overlap.
- Doorway traversal is valid.
- Unconnected boundaries remain solid.
- Current room detection works.
- Visited room state persists.
- Enemies spawn only once per room encounter.
- Cleared rooms do not respawn enemies.
- Player resources persist during room transitions. Compare sprint drain,
  regeneration delay and depletion lockout across crossings against
  equivalent ticks within a room.
- Facility restart resets all room state.

## Out of Scope

- Procedural room arrangement
- Locked doors and key items
- Enemy pursuit across rooms
- Room streaming
- Fog of war
- Minimap
- Boss encounters

## Acceptance Criteria

Checks reflect implementation and automated verification only.

- [x] Three connected rooms are playable.
- [x] Player can move continuously between rooms.
- [x] Walls and doorways have correct collision.
- [x] Camera follows the player between rooms.
- [x] Enemies activate when entering combat rooms.
- [x] Revisiting cleared rooms does not respawn enemies.
- [x] Health, ammunition, Energy, recovery and depletion state persist.
- [x] Restart resets the entire facility.
- [x] Existing tests and build pass.

## Human Validation

The user validated and approved room transitions and resource continuity.

1. Run `npm run dev` and open the printed URL without a room query.
   Verify empty Entry. Walk east with S+D and align with the first
   opening using W+D. Sprint through it and verify smooth camera motion,
   combat activation, three enemies and continuous Energy drain.
2. Check door collision during lockdown. Confirm enemies cannot attack
   across walls. Clear Combat, backtrack and reenter without respawns.
3. Cross an open doorway during recovery and again while holding Shift
   after depletion. Check no refill, delay reset or automatic reactivation.
   Verify HP and ammo persist and shots can cross the open passage.
4. Use S+A to align with the second opening and S+D to enter Final.
   Check four initial enemies and exterior walls. Clear and backtrack.
5. Die on another run and restart. Verify empty Entry, fresh camera,
   full resources, no sprint and a fresh encounter in Combat.

## Phase 1A revision review

The facility shares one player and sprint controller across all rooms.
Tests cover traversal, camera follow, collisions, resources, revisits and
reset. Additional checks compared identical movement inside Entry and
across its doorway during sprint, recovery delay, regeneration and
depletion lockout. Energy state matched in all four cases.

No gameplay changes were needed. Updated this ticket, project status,
roadmap and combat documentation. All 147 tests in 24 files, strict
TypeScript and an in-memory Vite production build passed. The review
used source and headless tests. Human approval is recorded above.
See the [handoff](../../PROJECT_STATUS.md) for the next ticket.

## Completion Report

BLACKSITE-016 was approved. One scene, fixed-step loop, player and
camera serve three aligned rooms. First visits create independent enemy
groups. The HUD displays stable room IDs. Open doors pass projectiles
using facility geometry and all surviving enemies. Leaving freezes local
AI and cancels pending windups into recovery. Restart clears all visits.

### Files

- Added `src/game-core/facility.ts` and `src/game-core/facility.test.ts`.
- Updated game-core room, encounter and enemies, renderer scene,
  `src/main.ts`, `src/main.test.ts`, `src/hud.ts`, `src/hud.css` and `index.html`.
- Updated architecture, procedural generation, combat, enemy AI,
  project status, roadmap and tickets BLACKSITE-016 and BLACKSITE-017.

### Automated validation

122 tests passed in 21 files. Tests include walking the entire route in
both directions, camera continuity, room labels, wall and projectile
collision, first visits, cleared rooms, resource persistence and restart.
Strict TypeScript and Vite production build passed with the existing
bundle warning. No lint script is configured.

### Limitations and next ticket

The layout is fixed. No enemy pursuit across rooms, streaming or
procedural placement. The user approved proceeding to BLACKSITE-018.
