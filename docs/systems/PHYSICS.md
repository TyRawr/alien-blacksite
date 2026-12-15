# Physics and Collision System

## Status

Planned for Phase 1A.6 under [ADR-002](../decisions/ADR-002-CONSTRAINED-3D.md).
[PHYS-001](../tickets/completed/BLACKSITE-PHYS-001.md) runs Rapier 3D
in isolation and has human approval. Gameplay migration is planned.

Existing custom collision remains authoritative until
the physics migration has been implemented and validated.

The [collision audit](../tickets/completed/BLACKSITE-AUDIT-001.md)
records the original height mismatch and the subsequent model adjustment.
Crawlers and walls now reach Y = 1.20, above the shot center at Y = 0.90.
The probe verifies a grounded hit against a fixed capsule. These visual
heights do not establish future jump containment or collider dimensions.

## Isolated experiment

`src/physics-probe/probe.ts` initializes `@dimforge/rapier3d-compat`
0.21.0 once per module. Each trial builds a fresh world, steps it
using `game-core/time.ts` and frees the world in a finally block.
The browser page and Vitest use the same renderer-independent replay.
The normal Vite game build excludes this development dependency.

The controller uses 0.01 clearance. For this flat fixture, horizontal
requests avoid the travel loss seen with a constant downward push.
Sprint counts progress along requested motion above 0.001 units per
tick to exclude tiny contact corrections. Neither adjustment changes
the live game. Revisit these experimental values on slopes, with slow
movement and at shallow angles before moving the player to Rapier.

The Crawler sensor receives ray queries but does not obstruct movement.
The original fixture steps once after gate removal. The facility check
below handles gate changes immediately without stepping.

## Static room colliders

[PHYS-002](../tickets/completed/BLACKSITE-PHYS-002.md) adds a
renderer-independent builder in `src/physics/room-colliders.ts`.
The caller initializes Rapier, creates the world and calls
`addRoomColliders(world, room)` once per instantiated room before
the initial world step. Each 0.2-unit floor ends at Y = 0. Static
cuboids use the already translated centers and half dimensions from
`roomSolids`. Closed preview sockets remain solid. Lights, decorative
meshes, pickups and the extraction marker create no static colliders.

Connected Combat owns two temporary gates and Final owns one.
`lockdownBlocks` supplies the same geometry to waves and Rapier.
The encounter owns safe closure timing. Mirror its barriers with
`setLocked(true)` and release with `setLocked(false)` on clear or reset.
Each gate stays registered. Its collision groups change between zero
and all groups. Pass **roomQueryGroups** to ray, shape and controller
queries. Unfiltered queries include open gates. In Rapier 0.21.0,
toggling enabled state instead left scene queries stale until a step.

The caller can reuse the colliders on restart. Call the room's
`dispose()` once to remove its colliders when unloading a room, or
free the entire world when discarding it. The builder never advances
time. The browser check drives the locks explicitly. The live game
does not yet synchronize with Rapier.

## Preferred Technology

Rapier 3D.

Official documentation:
https://rapier.rs/docs/

Use the official supported JavaScript/WebAssembly
distribution after validating package compatibility,
licensing, and deployment requirements.

## Design Principles

- Build the game, not a physics engine.
- Delegate geometric collision queries to an established
  physics library.
- Preserve custom gameplay rules.
- Keep gameplay simulation independent of rendering.
- Use simplified gameplay colliders rather than detailed
  animated rendering meshes.
- Avoid maintaining duplicate collision implementations
  after migration.

## Coordinate System

X and Z represent horizontal movement.

Y represents vertical elevation.

All gameplay positions should eventually support
three-dimensional coordinates.

Use a consistent world-unit convention throughout
rendering, physics, room definitions, and gameplay.

Approximately one world unit per meter is a provisional
design convention.

## Simulation Timing

Use the existing shared 60 Hz fixed timestep.

The physics world must advance in coordination with
the gameplay simulation.

Do not create an independent physics render-loop clock.

Do not reintroduce bullet-time time domains.

## Physics Authority

Establish one authoritative position for each physical
entity.

For kinematic characters:

1. Gameplay calculates the requested movement.
2. The physics controller resolves collisions.
3. The resolved position becomes authoritative state.
4. Babylon.js renders the resulting position.

Avoid bidirectional synchronization that allows rendering
meshes to overwrite gameplay state.

## Initial Collider Types

Player:
- Vertical capsule.

Small ground enemy:
- Capsule or sphere.

Large enemy:
- Simplified compound collider when required.

Walls and obstacles:
- Static cuboids or other simple shapes.

Floors and platforms:
- Static cuboids.

Ramps:
- Suitable static convex geometry.

Doors:
- Configurable blocking colliders.

Loot:
- Sensor volumes.

Projectiles:
- Raycasts or swept shape queries.

Explosions:
- Overlap queries.

## Character Movement

Use Rapier's character controller or an equivalent
validated library-provided solution.

Support:

- Walking.
- Sprinting.
- Wall sliding.
- Ground detection.
- Jumping.
- Landing.
- Falling.
- Small steps.
- Basic slope handling.

Gameplay code determines desired velocity, jump behavior,
Energy costs, and movement state.

Do not implement a general-purpose character collision
solver ourselves.

## Collision Filtering

Define explicit collision categories as needed:

- Static world.
- Player.
- Enemy.
- Player projectile.
- Enemy projectile.
- Pickup.
- Trigger.
- Optional dynamic prop.

Use library collision and query filtering capabilities.

Physical movement collision and damage detection are
separate concerns.

Do not assume that every damageable entity must physically
block every other entity.

## Hit Detection

Use physics-library queries to determine geometric hits.

Custom combat code determines:

- Damage.
- Armor mitigation.
- Critical hits.
- Weak-point modifiers.
- Damage attribution.
- Enemy aggression.
- Status effects.
- Death.
- Loot rewards.

For projectile weapons, resolve collisions across the
entire movement segment for each simulation step.

Resolve the nearest valid impact.

Walls must protect entities behind them.

Avoid projectile tunneling through thin geometry.

Account for moving targets where necessary and document
any limitations of the initial query approach.

Do not use detailed rendered mesh triangles as the
default authoritative damage geometry.

## Future Hurtboxes

Support separate concepts when justified:

- Movement collider.
- Damage hurtbox.
- Weak-point collider.
- Attack hitbox.
- Detection sensor.

Do not build an elaborate hitbox hierarchy until the
enemy or weapon design requires it.

## Advanced Physics

Defer until required:

- Dynamic rigid-body props.
- Physics-driven debris.
- Ragdolls.
- Complex joints.
- Destructible geometry.
- Moving platforms.
- Physical grenade bouncing.

Cosmetic effects should use Babylon.js effects and
particles when sufficient.

## Migration Strategy

1. Audit existing collision and movement code.
2. Validate Rapier integration separately.
3. Establish static room geometry.
4. Migrate existing player movement.
5. Migrate enemy movement.
6. Migrate combat collision queries.
7. Validate flat-ground gameplay.
8. Add vertical movement.
9. Remove superseded custom collision code.

Avoid maintaining two competing authoritative physics
systems.

Temporary migration adapters must be documented and
removed when no longer needed.

## Required Regression Coverage

- Player movement and sprinting.
- Wall and obstacle collision.
- Enemy pursuit.
- Enemy attacks.
- Projectile collision.
- Damage-triggered aggression.
- Room transitions.
- Door barriers.
- Enemy waves.
- Pickups.
- Energy.
- Death and restart.
- Expedition victory.

## Multiplayer Considerations

The physics world should be capable of operating without
a Babylon.js renderer.

Do not assume that deterministic physics alone guarantees
deterministic multiplayer gameplay.

Networking and multiplayer authority are future concerns.
