# Physics and Collision System

## Status

Phase 1A.6 under [ADR-002](../decisions/ADR-002-CONSTRAINED-3D.md).
[PHYS-001](../tickets/completed/BLACKSITE-PHYS-001.md), PHYS-002
and [PHYS-003](../tickets/completed/BLACKSITE-PHYS-003.md) are approved.
[PHYS-004](../tickets/completed/BLACKSITE-PHYS-004.md) is approved.
[PHYS-005](../tickets/completed/BLACKSITE-PHYS-005.md) is approved.
[PHYS-006](../tickets/completed/BLACKSITE-PHYS-006.md) is approved.

[PHYS-007](../tickets/completed/BLACKSITE-PHYS-007.md) through
[PHYS-009](../tickets/completed/BLACKSITE-PHYS-009.md) are approved.
[PHYS-010](../tickets/completed/BLACKSITE-PHYS-010.md) is approved.

## Collision ownership

The player simulation and pursuit require the Rapier movement adapter.
Cover queries take a ray callback from the physics world. Tests that
exercise physical collision use the same adapter and dispose their worlds.
The former planar movement fallback and nearest-impact helpers are gone.

Planar occupancy checks support template validation, navigation, spawn
slots, pickup placement and gate closure. Segment obstruction serves route
clearance and pickup visibility. The navigation grid checks corner distance
to keep shortcuts clear. AI separation contributes desired movement only.
Extraction still uses proximity on the floor. Review these assumptions
before placing interactions on vertically overlapping floors.

## Live movement

`src/physics/ready.ts` initializes Rapier 0.21.0 once before world creation.
`src/physics/movement.ts` steps one world per encounter at the start
of each active simulation tick. Restart reuses the world and opens
the gates. Scene disposal frees the world.

The controller uses 0.002 clearance. Vertical query capsules use
height 1.8 and radius 0.45 for the player and archetype dimensions
for enemies. For XZ checks their bases sit 0.01 above the flat floor to clear seams.
The adapter repositions a nonblocking capsule per shape for each
query. Progress
along the request must exceed 0.001 units per tick to exclude contact
corrections from sprint costs. AI still owns separation and navigation.
Loot, spawns and gate safety checks remain planar. Revisit
clearance and the progress threshold for slopes and slow movement.

The [collision audit](../tickets/completed/BLACKSITE-AUDIT-001.md)
records the original height mismatch and the subsequent model adjustment.
Crawlers reach Y = 1.20. Perimeter walls and closed gates reach Y = 2.40
in both rendering and collision. The player silhouette shows through these
surfaces when occluded. Interior cover and vault heights are unchanged.
Horizontal checks retain the floor footprint during jumps to contain the
player at walls and closed gates. A separate capsule sweep at player height
resolves Y and reports grounding and ceiling contact on the same tick.
It excludes walls, cover and gates so edge contact cannot trigger landing.
Entry adds static cuboids for the deck and stairs and a convex ramp built
from the same vertices as the mesh. After the footprint check, Rapier
sweeps the player at actual height against these surfaces with grounded
autostep. The vertical sweep disables sliding and probes up to 0.16 units
down from raised ground to follow slopes and treads. Grounding requires
a shortened downward sweep and controller support. On a miss only gravity
applies. All queries share one world and one fixed tick.

## Vault clearance

`src/physics/vault.ts` checks the first forward ray hit against marked
obstacle handles and reads the cuboid dimensions from Rapier. A support
ray checks the landing. A footprint sweep excludes only the selected
obstacle and includes all door thresholds, even open ones. Capsule sweeps
then check each tick of the arc against all geometry including the target.
The fixed simulation consumes one verified pose per tick. This assumes
static geometry within a room. Revisit before adding moving obstacles.

## Live combat queries

`src/physics/hits.ts` uses the movement world's room mask for cover.
Lockdown updates before projectile processing and releases after final
damage. No additional physics step is required. The player-to-muzzle
segment and each travel segment use a Rapier ray at launch height.
The nearest solid or live enemy stops the shot. Cover wins ties.

Enemy hurtboxes are upright cylinders using the archetype radius and
height. This preserves the full grounded hit radius at Y = 0.90.
Rapier tests shapes directly at post-pursuit positions, including new
spawns. Targets removed earlier in the tick cannot take another hit.
Player shots sample these targets once per tick.

Enemy shots compare a world-space cover ray with a ray against the
player capsule at tick start. Subtracting the player displacement from
shot travel accounts for horizontal and vertical motion during that tick.
Both times of impact are fractions of the same tick. Cover wins ties.
There is no jump immunity flag.

Melee checks 3D distance between actor bases and casts a cover ray
between them offset by half the attacker's height. Both tests run
at windup and impact. Actor bases default to Y = 0. Playable traversal
changes the player base height.

## Isolated experiment

Each trial in `src/physics-probe/probe.ts` builds a fresh world, steps it
using `game-core/time.ts` and frees the world in a finally block.
The browser page and Vitest use the same renderer-independent replay.

The controller uses 0.01 clearance. For this flat fixture, horizontal
requests avoid the travel loss seen with a constant downward push.
Sprint counts progress along requested motion above 0.001 units per
tick to exclude tiny contact corrections.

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
Each threshold stays registered and always blocks **enemyQueryGroups**.
Lockdown additionally blocks **roomQueryGroups**, the mask for player
movement and room queries. Unfiltered queries include open gates. In Rapier 0.21.0,
toggling enabled state instead left scene queries stale until a step.

The caller can reuse the colliders on restart. Call the room's
`dispose()` once to remove its colliders when unloading a room, or
free the entire world when discarding it. The builder never advances
time. The browser check drives the locks explicitly. The game mirrors wave barriers on activation and clearance.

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
- Intersect a Rapier sphere against each current enemy cylinder. Measure
  falloff to the nearest point on the solid cylinder in 3D, including tangency.
- A covered midpoint shields a partially exposed enemy. Start the cover ray
  just back along the incoming segment to avoid self-blocking on impact.
- Apply outward displacement through enemy movement and refresh pursuit paths.
  See [Combat](COMBAT.md) for launcher tuning.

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
