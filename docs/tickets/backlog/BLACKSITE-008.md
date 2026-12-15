# BLACKSITE-008: Basic Enemy Entity

## Status

Approved

## Objective

Introduce stationary damageable enemy entities and establish
the foundational enemy lifecycle.

## Dependencies

- BLACKSITE-007

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENEMY_AI.md

## Requirements

- Define a typed enemy definition.
- Create the initial Crawler enemy archetype.
- Suggested initial parameters:
  - Maximum health: 100
  - Collision radius: 0.4 world units
  - Movement speed: 3.5 world units per second
  - Attack damage: 10
- Make enemy parameters configurable.
- Spawn enemies at predefined enemy spawn locations.
- Render enemies with a distinct primitive mesh and color.
- Keep enemy state independent of rendering.
- Assign each enemy a stable runtime identifier.
- Implement projectile-to-enemy collision.
- Apply configured projectile damage.
- Clamp enemy health to valid bounds.
- Remove enemies from simulation and rendering on death.
- Ensure an enemy death event is emitted only once.
- Remove non-penetrating projectiles after hitting an enemy.
- Resolve geometry and enemy intersections in travel order
  so walls correctly protect enemies behind them.
- Include simple visual hit feedback.

## Automated Tests

- Enemies initialize with configured health.
- Projectile damage reduces enemy health correctly.
- Enemy health cannot become negative.
- Enemies die when health reaches zero.
- Dead enemies cannot receive additional damage.
- Death events are emitted once.
- Walls prevent projectile damage to enemies behind them.
- A non-penetrating projectile damages at most one enemy.

## Out of Scope

- Enemy movement
- Enemy attacks
- Enemy pathfinding
- Loot drops
- Experience points
- Bosses
- Multiple enemy archetypes

## Acceptance Criteria

Checks reflect automated tests and code review.

- [x] At least three enemies appear in the room.
- [x] Enemies remain stationary.
- [x] Shooting enemies produces visible hit feedback.
- [x] Enemies disappear after sufficient damage.
- [x] Walls protect enemies from projectiles.
- [x] Dead entities are properly cleaned up.
- [x] Tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-009.

1. Run `npm run dev` and open the printed URL. Move around the orange
   obstacles toward the room center to see all three red Crawlers.
2. Confirm they stay at their spawn points and never attack.
3. From the center, aim at the base of the far upper Crawler through
   the orange obstacle. Hold fire and confirm no flash or death.
4. Move to a clear angle. Click four times about half a second apart.
   Check for a brief white flash on each of the first three hits and
   disappearance on the fourth. Repeat for each remaining Crawler.
5. Verify the room stays empty. Reload to restore all three.

## Completion Report

BLACKSITE-007 was approved. Stationary Crawlers use typed room data
and configurable parameters. The existing projectile simulation checks
enemy circles and solid rectangles in travel order, including the spawn
segment. The first contact consumes the shot. The renderer displays
individual hit flashes and removes dead enemies. No dependencies added.

### Files

- Added `enemies.ts` and `enemies.test.ts` in both `src/game-core/`
  and `src/renderer/`.
- Updated `src/main.ts`, `src/game-core/collision.ts` and
  `src/game-core/projectiles.ts`.
- Updated architecture, combat, enemy AI, project status, roadmap
  and tickets BLACKSITE-007 and BLACKSITE-008.

### Automated validation

All 49 Vitest tests passed. Coverage includes spawn IDs and health,
configured damage, nearest hits, cover, overkill, one-time death,
four-hit elimination, individual feedback and mesh cleanup.
Strict TypeScript and Vite production build passed with the existing
chunk size warning. No lint script is configured.

### Limitations and next ticket

The user approved the stationary enemies and requested BLACKSITE-009.
