# BLACKSITE-009: Enemy Pursuit and Navigation

## Status

Complete

## Objective

Allow enemies to pursue the player while navigating around
solid room geometry.

## Dependencies

- BLACKSITE-008

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/ENEMY_AI.md
- docs/systems/PROCEDURAL_GENERATION.md
- docs/systems/ENERGY.md

## Requirements

- Introduce basic enemy behavior states:
  - Idle
  - Pursue
  - Dead
- Configure an enemy detection radius.
- Transition from Idle to Pursue when the player enters
  detection range.
- Move pursuing enemies toward the player.
- Use existing collision geometry to prevent wall penetration.
- Use direct movement when the route is unobstructed.
- Implement simple grid-based navigation for blocked routes.
- Prefer A* or another justified grid-based search algorithm.
- Derive navigation obstacles from existing room definitions.
- Account for enemy collision radius when determining
  walkable navigation cells.
- Recalculate paths at a bounded configurable frequency.
- Do not run a full pathfinding search every rendering frame.
- Add lightweight local separation behavior to reduce
  enemy stacking.
- Stop enemies at a configurable distance from the player.
- Handle unreachable destinations without errors.
- Use the shared fixed step for enemy movement.
- Preserve existing projectile and damage behavior.

## Automated Tests

- Enemies pursue a player within detection range.
- Enemies remain idle outside detection range.
- Enemies respect movement speed.
- Navigation routes around a rectangular obstacle.
- Unreachable destinations are handled safely.
- Enemies do not enter blocked navigation cells.
- Dead enemies do not move or calculate paths.

## Out of Scope

- Enemy attacks
- Complex squad coordination
- Flanking behavior
- Dynamic navigation meshes
- Advanced behavior trees
- Multiple enemy types

## Acceptance Criteria

Checks reflect automated tests and code review.

- [x] Enemies pursue the player.
- [x] Enemies navigate around room obstacles.
- [x] Enemies cannot pass through walls.
- [x] Multiple enemies do not consistently occupy one point.
- [x] Enemies stop near the player.
- [x] Player can kill pursuing enemies.
- [x] Pathfinding workload is bounded.
- [x] Tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-010.

1. Run `npm run dev` and open the printed URL. Stay at spawn briefly.
   All three Crawlers begin outside detection range.
2. Move around the nearest orange block toward the center. Confirm the
   Crawlers start following as they come within 12 units.
3. Put an obstacle between you and a Crawler. Stop and watch it round
   the obstacle. Change direction and check that it follows without
   cutting through corners or perimeter walls.
4. Let all three approach. Check they spread out and stop nearby without
   attacking. Retreat and strafe while firing. Verify hit flashes and death.
5. Reload to repeat with all three enemies.

## Completion Report

BLACKSITE-008 was approved. Idle Crawlers detect by distance and then
continue pursuit until death. The fixed step uses direct routes or a
cached grid path, circular wall sliding and local separation. The renderer
interpolates enemy positions. No dependencies added.

### Files

- Added `src/game-core/navigation.ts`, `src/game-core/pursuit.ts` and
  `src/game-core/pursuit.test.ts`.
- Updated `src/main.ts`, `src/game-core/enemies.ts`,
  `src/renderer/enemies.ts` and `src/renderer/enemies.test.ts`.
- Updated architecture, enemy AI, procedural generation, bullet time,
  project status, roadmap and tickets BLACKSITE-008 and BLACKSITE-009.

### Automated validation

All 57 Vitest tests passed. They include detection, scaled elapsed time,
speed, stopping, clearance, routes from all spawns, moving targets,
unreachable goals, bounded searches, separation, interpolation and death.
Strict TypeScript and Vite production build passed with the existing
bundle size warning. No lint script is configured.

### Limitations and next ticket

The static grid can miss narrow passages. Separation permits transient
overlap. The user approved pursuit and requested BLACKSITE-010.
