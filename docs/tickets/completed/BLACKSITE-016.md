# BLACKSITE-016: Modular Room Templates

## Status

Complete

## Objective

Refactor the existing single-room environment into
reusable, validated room templates suitable for future
procedural generation.

## Dependencies

- BLACKSITE-003
- BLACKSITE-007
- BLACKSITE-009
- BLACKSITE-015

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/systems/PROCEDURAL_GENERATION.md
- docs/systems/ENEMY_AI.md
- docs/systems/COMBAT.md

## Requirements

- Inspect and reuse the existing typed room definitions.
- Distinguish reusable room templates from individual
  room instances.
- Each template should define:
  - Stable template identifier
  - Width and depth
  - Floor geometry
  - Perimeter boundaries
  - Interior obstacles
  - Door connection sockets
  - Player entry positions
  - Enemy spawn positions
  - Optional loot spawn positions
- Define geometry in room-local coordinates.
- Define door sockets with position, orientation, and
  opening width.
- Use consistent coordinate and orientation conventions.
- Support translation into facility world coordinates.
- Support compatible door-to-door connections.
- Derive rendering, collision geometry, and navigation
  from the same room data.
- Define at least three distinct templates:
  - Entry room
  - Combat room
  - Final encounter room
- Include different obstacle arrangements.
- Validate room dimensions and geometry.
- Validate that spawn positions are navigable.
- Validate that door sockets are located on boundaries.
- Validate that door openings are sufficiently wide.
- Preserve the existing playable combat room.
- Ensure existing gameplay systems can consume the
  room instance rather than a hardcoded room definition.

## Implementation Guidance

Avoid building a full procedural generation framework.

Prefer extending current room types over creating
parallel representations.

Do not allow the visual geometry, collision data, and
navigation data to become independently maintained
sources of truth.

Room rotation can be deferred if translation and
opposing door alignment are sufficient for Phase 1.

## Automated Tests

- Valid templates pass validation.
- Invalid dimensions are rejected.
- Invalid spawn positions are rejected.
- Door sockets must align with room boundaries.
- Door openings must satisfy minimum width.
- Room-local coordinates translate correctly.
- Separate instances do not share mutable runtime state.
- Render and collision geometry derive from the same data.

## Out of Scope

- Random room selection
- Seeded generation
- Facility graph generation
- Actual room transitions
- Room streaming
- Dynamic lighting
- Production environment assets

## Acceptance Criteria

Checks reflect automated validation and code review.

- [x] Three distinct room templates exist.
- [x] Templates are reusable and independently validated.
- [x] Geometry is defined independently of rendering.
- [x] Door sockets are represented explicitly.
- [x] Spawn locations are valid.
- [x] Existing single-room gameplay remains functional.
- [x] Existing tests and build pass.
- [x] Room template format is documented.

## Human Validation

The user approved proceeding to BLACKSITE-017.

1. Run `npm run dev`. Open the printed URL without a query. Verify
   the connected facility starts in empty Entry with the combat HUD.
2. Append `?room=entry`, `?room=combat` and `?room=final` in turn.
   Expect zero, three and four initial enemies respectively. Move around the
   room to inspect spawn locations and available space.
3. Inspect the cyan gates. Entry and final each have one, combat has
   two. Walk and fire against gates, walls and cover. All should block
   movement and shots while rooms are disconnected.
4. Check pursuit around cover, attacks, damage, reloading, sprinting
   and HUD updates. Allow defeat and restart in each combat layout. Verify the
   same room, spawn positions and camera return.

## Completion Report

All four dependencies are approved. The original combat room remains
the default. Three typed templates share validation, translation and
socket alignment. Geometry drives rendering, collision and navigation.
The development query selects one standalone instance. No dependencies
or generation framework were added.

### Files

- Added `src/game-core/templates.ts`, `templates.test.ts` and `validate-room.ts`.
- Updated game-core room, navigation and collision tests, renderer scene
  and scene tests, plus `src/main.ts` and `src/main.test.ts`.
- Updated architecture, procedural generation, combat, enemy AI,
  project status, roadmap and tickets BLACKSITE-015 and BLACKSITE-016.

### Automated validation

116 Vitest tests passed in 20 files. Coverage includes invalid dimensions,
geometry and spawns, route connectivity, socket constraints, translation,
instance isolation, aligned openings and rendered mesh bounds.
Strict TypeScript and Vite build passed with the existing size warning.
The production bundle scan found no development selector. No lint script
is configured.

### Limitations and next ticket

Preview rooms use closed gates. Open socket alignment is tested in code.
The user approved the room templates and requested BLACKSITE-017.
