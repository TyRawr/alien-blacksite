# Grid-Based Procedural Floor Generation

## Status

Planned for Phase 2.

Implementation begins after physics and traversal
requirements are validated.

## Objective

Generate varied, interconnected facilities using
predictable room placement rules.

Avoid arbitrary three-dimensional room packing.

## Core Concept

A facility consists of discrete floors.

Each floor is generated independently using a
two-dimensional occupancy grid.

Individual rooms contain authored three-dimensional
geometry and traversal features.

Rooms may include platforms, stairs, ramps, and
vaultable obstacles without requiring the generator
to reason about arbitrary 3D architecture.

## Coordinate System

X and Z:
- Horizontal world coordinates.

Y:
- Vertical world coordinate.

Floor index:
- Logical identifier for a discrete facility level.

Initial relationship:

floorElevation = floorIndex * floorHeight

The logical floor index remains distinct from a
character's current physical elevation.

A player standing on a crate has not necessarily
changed facility floors.

## Proposed Spatial Conventions

| Property | Provisional value |
|----------|-------------------|
| World grid unit | 1 unit |
| Room placement increment | 4 units |
| Standard floor height | 4 units |
| Standard door width | 2 units |
| Allowed rotations | 0, 90, 180, 270 degrees |

These values require validation against actual room
geometry, character dimensions, ceiling clearance,
camera behavior, and traversal mechanics.

The floor height must accommodate the room's occupied
vertical envelope and required structural clearance.

Do not hardcode provisional values across multiple
unrelated systems.

## Floor Definition

A logical floor should eventually contain:

- Stable floor identifier.
- Floor index.
- Seed.
- Room instances.
- Room connections.
- Occupied grid cells.
- Entry location.
- Exit or floor transition location.
- Encounter configuration.
- Optional biome or lighting configuration.

## Room Templates

Each reusable room template should define:

- Stable template identifier.
- Grid footprint width.
- Grid footprint depth.
- Vertical envelope.
- Compatible door sockets.
- Static geometry definitions.
- Walkable surfaces where required.
- Player entry positions.
- Enemy spawn points.
- Loot spawn points.
- Authored traversal features.
- Lighting preset.
- Optional encounter configuration.

Use existing room definitions where practical.

Do not introduce speculative schema fields that have
no immediate consumer.

## Room Instances

A room instance references its reusable template.

It additionally defines:

- Stable runtime identifier.
- Floor assignment.
- Grid position.
- World position.
- Allowed rotation.
- Connected door sockets.
- Encounter state.
- Visited and cleared state.
- Runtime loot state.

Template data should not contain mutable expedition
state.

## Door Connections

Door sockets should define:

- Stable socket identifier.
- Local position.
- Orientation.
- Opening width.
- Compatible connection type.
- Required traversal capability, if any.

Room connections must be explicit and validated.

Unconnected doorways must remain sealed.

Connected doorways must support valid traversal and
correct collision behavior.

Mandatory connections should initially use compatible
ground-level sockets.

## Generation Pipeline

1. Initialize a seeded random source.
2. Generate a logical room graph.
3. Establish an entry-to-exit path.
4. Add optional branches.
5. Select compatible room templates.
6. Place room footprints on the occupancy grid.
7. Validate occupied cells and spatial bounds.
8. Connect compatible room sockets.
9. Populate encounters and loot.
10. Select room lighting configurations.
11. Validate connectivity and traversal requirements.
12. Instantiate the facility's geometry and runtime state.

Reproduce layouts from the same seed, generator version and content version.

Do not depend on rendering to validate logical layouts.

## Multiple Floors

Generate each facility floor independently.

Connect floors through designated transition locations.

Preferred initial transition:
- Elevator or explicit transition room.

Potential later transition:
- Authored staircase connecting discrete floors.

Do not require all floors to exist in one active
physics or rendering scene.

Loading one floor at a time is acceptable and may
reduce complexity and resource usage.

Preserve appropriate expedition state during floor
transitions.

## Verticality Within Rooms

Room templates may include:

- Raised platforms.
- Low crates.
- Vaultable barriers.
- Stairs.
- Ramps.
- Elevated walkways.
- Small authored gaps.

The generator should treat the room as a standardized
footprint and bounded vertical envelope.

It should not dynamically invent platforming puzzles
or arbitrary traversal geometry.

## Navigation

Retain existing horizontal grid navigation for
ground-based enemies initially.

Potential later approach:

- Separate navigation regions for walkable surfaces.
- Explicit traversal links between regions.
- Enemy-specific traversal capabilities.

Evaluate established navigation libraries if the
existing approach is no longer sufficient.

Do not implement a custom general-purpose navigation
mesh generator.

## Validation

Generated floors must satisfy:

- No incompatible room footprint overlap.
- Valid door alignment.
- Reachable mandatory rooms.
- Reachable extraction or transition location.
- Valid enemy spawn positions.
- Valid player spawn positions.
- Consistent collision geometry.
- Valid room vertical envelopes.
- No required traversal beyond player capabilities.
- No required jumps across unvalidated gaps.
- No unintended escape from facility boundaries.

Mandatory progression must remain achievable.

Use a large deterministic seed test suite before
commercial release.

## Persistence

Persist the appropriate generation metadata:

- Expedition seed.
- Floor seed where applicable.
- Generator version.
- Content version.
- Current floor.
- Runtime state changes.

The generation seed reconstructs the original layout,
not all subsequent gameplay changes.

Preserve compatibility with the planned Supabase
persistence architecture.

## Out of Scope

- Arbitrarily rotated rooms.
- Freeform three-dimensional spatial packing.
- Overlapping multistory room placement.
- Automatically generated parkour puzzles.
- Complex destructible architecture.
- Continuous open-world generation.
- Procedural terrain.
