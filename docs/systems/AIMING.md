# Aiming and Three-Dimensional Hit Detection

## Status

[PHYS-008](../tickets/completed/BLACKSITE-PHYS-008.md) implements horizontal
aim on raised surfaces and is approved. [3D combat queries](PHYSICS.md#live-combat-queries)
use the actual launch height.

## Objective

Preserve intuitive mouse-based horizontal aiming while
supporting real three-dimensional projectile collision
and limited vertical player movement.

## Design Decision

Player aiming remains horizontal.

The player does not manually control weapon pitch.

Projectiles exist in three-dimensional world space.

This separates player input complexity from physics
complexity.

## Coordinate Convention

X and Z define horizontal aim direction.

Y defines vertical elevation.

Horizontal aim direction must be normalized.

## Mouse Projection

Use Babylon.js camera ray projection.

Intersect the camera ray with a horizontal reference
plane.

Calculate the horizontal direction from the player
toward the resulting world-space point.

Keep Babylon.js-specific projection logic in the
renderer or input adapter.

The simulation receives a normalized gameplay aim
direction rather than depending directly on camera
or rendering objects.

## Airborne Aiming

For ranged fire, intersect the pointer ray with the horizontal plane at
the current foot height plus the equipped weapon’s muzzle height. Use the
simulation position on each firing tick, including jumps and landings.
The displayed pose uses the interpolated player position for facing.
Melee retains the last grounded plane.

The shot travels through the world point under the cursor at release
unless blocked or out of range. Camera motion and later pointer movement
do not redirect it. Empty space does not stop a shot.

## Projectile Origin

Projectiles originate from the actual configured
three-dimensional muzzle position.

The muzzle position includes:

- Player position.
- Player elevation.
- Weapon height offset.
- Forward muzzle offset.

The projectile must not originate inside solid geometry
or bypass nearby cover.

## Initial Firing Model

Direction:

- X: horizontal aim X.
- Y: zero.
- Z: horizontal aim Z.

This produces horizontal shots at the current weapon
muzzle elevation.

Grounded players shoot at normal combat height.

Airborne players shoot at their elevated muzzle height.

Players standing on platforms shoot at the platform's
elevation plus their muzzle offset.

## Authoritative Hit Detection

Use the physics world for projectile collision queries.

A shot must interact with actual three-dimensional
world geometry and enemy hurtboxes.

Projectiles should:

- Hit walls and cover.
- Hit enemies at intersecting elevations.
- Pass above or below enemies when appropriate.
- Stop at the nearest valid blocking impact.

Do not resolve damage exclusively using X/Z overlap.

Do not visually render shots at one elevation while
silently resolving damage at an unrelated elevation.

## Supported Firing Models

Initial:

- Horizontal simulated projectiles.
- Horizontal swept ray or shape queries.

Future, when justified:

- Hitscan firearms.
- Swept large projectiles.
- Physical grenades.
- Area-of-effect attacks.
- Automatic vertical aim adjustment.

Avoid implementing unnecessary weapon categories
before the associated weapons are introduced.

## Elevated Combat

Strict horizontal shooting may prevent players at
different elevations from hitting each other.

This is an accepted limitation for the first prototype.

Evaluate whether automatic vertical aiming is necessary.

Potential future approach:

- Player controls horizontal aim.
- A valid visible enemy is identified near the cursor.
- The game adjusts weapon pitch within defined limits.
- Physics queries verify unobstructed line of sight.

Do not introduce automatic targeting until the gameplay
need has been established.

## Alternative Firing Model Considered

Floor-plane shooting:

Resolve player shots at a fixed combat height associated
with the current floor, regardless of jump elevation.

This approach is simpler in some respects but risks
disagreement between visual shots and authoritative
hit detection.

It is not the preferred initial implementation.

It may be reconsidered after playtesting if strict
horizontal firing feels unintuitive.

## Enemy Projectile Prototype

[PHYS-009](../tickets/completed/BLACKSITE-PHYS-009.md) adds one ranged
Crawler to the first Combat wave. Its pink projectile travels at a fixed
0.45-unit elevation. It aims at the player's XZ position on release.
Rapier checks the moving player capsule throughout each tick.

Validate:

- A grounded player can be hit.
- A jumping player can avoid the projectile.
- Jumping too early or too late can still result in damage.
- Walls block the projectile.
- Projectile height matches visible behavior.
- No artificial invulnerability is required.

## Melee Attacks

Use three-dimensional distance, overlap, or shape
queries appropriate to the enemy attack.

Preserve existing windup and recovery mechanics.

Do not allow melee attacks to damage players through
walls or across unreachable elevations.

## Visual Feedback

The rendered muzzle position, projectile trajectory,
impact effect, and damage location should agree.

Provide useful feedback when a horizontal shot passes
above or below a target.

Avoid requiring players to understand invisible
collision geometry to aim effectively.

## Out of Scope

- Free three-dimensional manual aiming.
- Target lock-on systems.
- Complex aim assistance.
- Per-triangle animated mesh hit detection.
- Advanced ballistic penetration.
- Multiplayer lag compensation.
