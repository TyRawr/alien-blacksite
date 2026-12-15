# BLACKSITE-003: Graybox Environment

## Status

Complete

## Objective

Create a simple enclosed test environment for developing
movement, combat, collision, and enemy behavior.

## Dependencies

- BLACKSITE-002

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/PROCEDURAL_GENERATION.md

## Requirements

- Create one rectangular test room.
- Suggested room dimensions: 20 x 20 world units.
- Define the room using typed data rather than scattered
  mesh creation calls.
- Include a flat floor and four perimeter boundaries.
- Include at least three rectangular interior obstacles.
- Include a designated player spawn position.
- Include at least three designated enemy spawn positions.
- Use primitive geometry and simple materials.
- Ensure walls and obstacles are visually distinguishable.
- Keep perimeter geometry low enough to preserve visibility.
- Define obstacle positions and dimensions independently
  of Babylon.js mesh instances.
- Keep room data reusable by future collision and
  procedural generation systems.
- Preserve the existing isometric camera.

## Out of Scope

- Procedural generation
- Room transitions
- Physics engine integration
- Actual collision enforcement
- Enemy implementation
- Production environment assets
- Advanced lighting

## Acceptance Criteria

Checks reflect automated validation and code review.

- [x] Floor and perimeter boundaries render correctly.
- [x] Interior obstacles are visible.
- [x] Room dimensions are configurable through typed data.
- [x] Spawn locations are defined.
- [x] Geometry definitions can be accessed without Babylon.js.
- [x] No obstacles overlap designated spawn positions.
- [x] Existing tests and build pass.

## Human Validation

The user approved the room and requested BLACKSITE-004.

1. Run `npm run dev` and open the printed URL at 100% zoom.
2. At 1200×600, check that four low blue-gray walls enclose the floor
   and four orange obstacles are easy to distinguish.
3. Inspect the central opening and routes around both ends of each
   obstacle. Assess whether there is enough space for future combat.
4. Resize to 600×600, then 300×600, then back to 1200×600. Check that
   every wall remains in frame without stretching or changing angle.

## Completion Report

BLACKSITE-002 was approved. The prototype cube was replaced with a
20×20 room, four 0.6-unit walls and four 1.5-unit obstacles. The existing
camera uses room dimensions for its framing and distance. One player
spawn and three enemy spawns are data only. No new dependencies.

### Files

- Added `src/game-core/room.ts` and `src/game-core/room.test.ts`.
- Updated `src/renderer/scene.ts`, `scene.test.ts`, `camera.ts` and `camera.test.ts`.
- Updated architecture, procedural generation notes, project status,
  roadmap and tickets BLACKSITE-002 and BLACKSITE-003.

### Automated validation

All six Vitest tests passed with `npm test`. Coverage includes spawn
clearance, block overlap, a rectangular room, mesh bounds, camera pose
and viewport resizing. `npm run build` passed strict TypeScript and Vite
bundling with the existing chunk size warning. No lint script is configured.

### Limitations and next ticket

Spawn tests check points only. Collision, navigation, actors and generation
are outside scope. The user approved proceeding to BLACKSITE-004.
