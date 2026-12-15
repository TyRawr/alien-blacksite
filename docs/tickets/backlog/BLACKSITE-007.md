# BLACKSITE-007: Wall and Obstacle Collisions

## Status

Approved

## Objective

Prevent players and projectiles from passing through
solid room geometry.

## Dependencies

- BLACKSITE-006

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/PROCEDURAL_GENERATION.md

## Requirements

- Derive collision geometry from existing room definitions.
- Keep collision calculations independent of Babylon.js meshes.
- Use simple 2D collision shapes on the X/Z plane.
- Represent walls and obstacles using axis-aligned rectangles.
- Represent the player using a configurable circular collider.
- Prevent the player from entering solid geometry.
- Prevent the player from leaving room boundaries.
- Support sliding along walls rather than stopping all
  movement when one movement component is blocked.
- Resolve movement consistently near corners.
- Prevent projectiles from passing through solid obstacles.
- Use swept projectile collision or segment intersection
  to prevent tunneling through thin geometry.
- Resolve projectile impact at the first intersected obstacle.
- Remove projectiles after impact.
- Expose collision queries for future enemy navigation.
- Include optional development-only collider visualization
  if useful for validation.

## Implementation Guidance

Prefer a lightweight custom 2D collision implementation.

Do not introduce a full physics engine unless the current
implementation demonstrates a concrete need.

## Automated Tests

- Player cannot cross a perimeter wall.
- Player cannot enter an interior obstacle.
- Player slides along walls.
- Corner movement does not cause invalid positions.
- High-speed projectiles cannot tunnel through thin walls.
- Nearest obstacle intersection is selected.
- Projectiles disappear after impact.
- Spawn positions remain collision-free.

## Out of Scope

- Enemy-to-enemy collision
- Dynamic rigid bodies
- Destructible geometry
- Height-based collision
- Physics-driven objects
- Collision damage

## Acceptance Criteria

Checks reflect automated tests and code review.

- [x] Player cannot leave the room.
- [x] Player cannot walk through obstacles.
- [x] Player slides smoothly along walls.
- [x] Projectiles stop at walls and obstacles.
- [x] Collision remains correct at different rendering rates.
- [x] Collision logic is testable without a renderer.
- [x] Tests and build pass.

## Human Validation

The user approved proceeding to BLACKSITE-008.

1. Run `npm run dev` and open the printed URL.
2. From spawn, hold S into the nearest corner. Hold A or D to slide
   along a wall. Reverse direction and check for sticking or jitter.
3. Approach every wall and orange obstacle from several angles. Push
   against edges and corners, then move away. Check the teal capsule
   stays outside solid geometry.
4. Hold left click toward a wall and each obstacle from a distance
   and while touching it. Check that cyan streaks never emerge beyond
   the first solid. The yellow direction indicator is separate from shots.

## Completion Report

BLACKSITE-006 was approved. The existing fixed step shares room geometry
between a configurable player circle and projectile segment tests.
Axis sweeps support sliding. The nearest hit removes the projectile.
The renderer draws the streak behind its simulated tip. No physics
dependency or optional debug overlay was added.

### Files

- Added `src/game-core/collision.ts` and `src/game-core/collision.test.ts`.
- Updated `src/main.ts`, `player.ts` and `projectiles.ts` in both game-core
  and renderer, and `src/renderer/projectiles.test.ts`.
- Updated architecture, combat and procedural generation notes, status,
  roadmap and tickets BLACKSITE-006 and BLACKSITE-007.

### Automated validation

All 43 Vitest tests passed. They include all perimeter faces, spawn
clearance, corner movement at 30, 60 and 144 FPS, sliding, thin geometry,
nearest hits, blocked spawns and mesh disposal. Strict TypeScript and
Vite production build passed with the existing bundle size warning.
No lint script is configured.

### Limitations and next ticket

Collision uses static XZ footprints and assumes valid starting positions.
Height, damage and dynamic bodies are outside scope. The user approved proceeding to BLACKSITE-008.
