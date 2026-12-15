# ADR-002: Constrained 3D Gameplay Architecture

## Status

Accepted design direction.

Implementation pending.

Rapier 3D integration remains subject to a successful
technical proof of concept.

## Context

BLACKSITE began as a 3D-rendered isometric shooter with
a two-dimensional gameplay simulation.

The existing implementation uses Babylon.js for rendering
and custom TypeScript logic for gameplay, collision,
navigation, projectiles, and combat.

The project has since removed bullet time in favor of
Energy-based sprinting and a shared fixed-timestep clock.

New gameplay requirements include:

- Jumping.
- Basic platforming.
- Vaulting over obstacles.
- Elevated walkable surfaces.
- Jumping over enemy projectiles.
- Predictable procedural room generation.
- Potential future cooperative multiplayer.

Extending the custom two-dimensional collision system
to support unrestricted three-dimensional interactions
would introduce unnecessary complexity.

## Decision

Adopt a constrained 3D gameplay architecture consisting of:

1. Full three-dimensional rendering.
2. Full three-dimensional physics and collision.
3. Horizontal player aiming.
4. Grid-based two-dimensional room placement.
5. Discrete floor elevations.
6. Authored vertical traversal features within rooms.

This is a deliberately constrained 3D game, sometimes
described as a 2.5D gameplay model.

The game is not intended to become an unrestricted
three-dimensional shooter or precision platformer.

## Rendering

Retain Babylon.js as the rendering engine.

Use existing Babylon.js capabilities for:

- Cameras.
- Lighting.
- Shadows.
- Standard and PBR materials.
- Skeletal animation.
- Particles.
- Post-processing.
- GLB/glTF asset loading.
- Node Materials.

Avoid custom rendering implementations where existing
engine capabilities are sufficient.

Use custom GLSL or WGSL shaders only when justified by
a concrete visual requirement.

## Physics

Rapier 3D is the preferred physics library.

Use an existing physics library rather than developing
a custom general-purpose physics engine.

Rapier should eventually handle:

- Character collision.
- Ground detection.
- Collision-constrained movement.
- Static world geometry.
- Raycasts.
- Shape casts.
- Collision filtering.
- Sensors.
- Projectile hit queries.
- Platform collision.
- Optional rigid-body interactions.

A successful proof of concept is required before
committing to the migration.

Do not introduce Rapier during the atmosphere phase.

## Game Simulation

Retain the existing shared 60 Hz fixed-timestep clock.

Gameplay rules remain custom TypeScript.

The simulation must remain independent of Babylon.js.

Physics and rendering should not maintain competing
authoritative versions of entity positions.

Use a clear synchronization boundary between the
game simulation, physics world, and renderer.

## Aiming

The player controls horizontal weapon direction.

Unrestricted manual vertical aiming is not planned.

Weapons initially fire horizontally from their actual
three-dimensional muzzle positions.

Projectiles interact with real three-dimensional
colliders.

Jumping must not grant artificial invulnerability.

Automatic vertical aim adjustment may be considered
after playtesting.

## Procedural Generation

Generate individual floors using two-dimensional grids.

Rooms occupy standardized rectangular footprints.

Room templates contain authored geometry, platforms,
obstacles, doors, lighting, and traversal opportunities.

The procedural generator does not construct arbitrary
three-dimensional architecture.

Floor transitions use explicit transition locations,
such as elevators or designated stairwells.

## Enemy Navigation

Retain the existing ground-based navigation system
initially.

Introduce elevation-aware navigation only when
gameplay requires it.

Do not develop a custom general-purpose navigation
mesh engine.

Evaluate established navigation libraries if existing
grid navigation becomes insufficient.

## Multiplayer

Future cooperative multiplayer remains possible.

Preserve:

- Stable entity identifiers.
- Serializable gameplay state.
- A shared fixed simulation timestep.
- Renderer-independent gameplay.
- Explicit gameplay commands.
- Deterministic procedural generation.

Do not implement networking, matchmaking, synchronization,
rollback, or multiplayer hosting during this phase.

## Consequences

Benefits:

- Existing rendering investment is preserved.
- Complex collision algorithms can be delegated.
- Vertical gameplay becomes possible.
- Procedural generation remains predictable.
- Aiming remains accessible.
- Future headless simulation remains possible.

Costs:

- Existing collision code requires migration.
- Character positions require meaningful Y coordinates.
- Projectile and melee hit detection require 3D queries.
- Existing room geometry needs appropriate colliders.
- Enemy navigation requires careful scope management.
- Elevated combat requires additional playtesting.

## Implementation Order

1. Finish the atmosphere and flashlight phase.
2. Perform a technical audit of the current collision code.
3. Validate Rapier 3D with a small proof of concept.
4. Migrate existing flat-ground gameplay.
5. Introduce jumping and grounding.
6. Introduce platforms and basic vaulting.
7. Validate horizontal aiming at different elevations.
8. Perform regression testing.
9. Begin grid-based procedural floor generation.

## Non-Goals

- Building a custom physics engine.
- Arbitrary three-dimensional dungeon generation.
- Unrestricted vertical aiming.
- Complex parkour.
- Multiplayer implementation.
- Advanced rigid-body interactions.
- Fully destructible environments.
- Arbitrarily overlapping multistory rooms.

## Related Documentation

- docs/systems/PHYSICS.md
- docs/systems/TRAVERSAL.md
- docs/systems/AIMING.md
- docs/systems/FLOOR_GENERATION.md
