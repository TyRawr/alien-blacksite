# Vertical Traversal System

## Status

Planned.

Requires validated 3D physics integration.

## Objective

Introduce limited vertical movement that improves combat,
exploration, and environmental interaction without turning
BLACKSITE into a precision platforming game.

## Supported Mechanics

- Walking.
- Sprinting.
- Jumping.
- Landing.
- Falling.
- Walking onto small steps.
- Traversing ramps.
- Jumping onto low platforms.
- Jumping over enemy projectiles.
- Contextual vaulting over suitable obstacles.

## Controls

WASD:
- Existing horizontal movement.

Shift:
- Existing Energy-based sprinting.

Space:
- Jump when grounded.
- Contextual vault when a valid obstacle is detected.

Mouse:
- Existing horizontal aiming.

The exact interaction priority between jumping and
vaulting requires playtesting.

## Initial Balance Proposal

| Attribute | Proposed default |
|-----------|------------------|
| Walking speed | 5 units/s |
| Sprint speed | 8 units/s |
| Gravity | 9.81 units/s^2 |
| Initial jump velocity | 5 units/s |
| Automatic step height | 0.3 units |
| Maximum vault height | 1.2 units |
| Vault duration | 0.45 seconds |
| Jump Energy cost | 10 |
| Vault Energy cost | 15 |

These values are provisional, not finalized requirements.

Under ideal ballistic assumptions, the proposed jump
velocity and gravity produce approximately 1.27 units
of vertical rise.

Actual movement depends on collision, controller settings,
air control, and simulation discretization.

All balance values must be configurable.

## Movement State

Introduce only the state required by actual gameplay.

Potential states:

- Grounded.
- Airborne.
- Vaulting.
- Defeated.

Reuse existing sprint and game lifecycle state.

Avoid introducing a complex general-purpose movement
framework.

## Jumping

- Jump requires a valid grounded state.
- Jump consumes the configured Energy amount if enabled.
- Apply configurable initial vertical velocity.
- Apply gravity during airborne movement.
- Use physics collision queries to resolve movement.
- Detect landing using the character controller.
- Prevent unintended repeated airborne jumps.
- Handle ceilings and overhead obstacles.
- Preserve horizontal movement and aim input.
- Do not grant invulnerability while airborne.

## Platforming

Support authored static platforms and raised surfaces.

Platforms must remain inside the room's standardized
vertical envelope.

Support standing on platforms and falling from edges.

Keep initial platform arrangements simple.

Do not require precise jumping to complete mandatory
expedition objectives until the mechanic is validated.

## Vaulting

Vaulting is a controlled traversal action.

Use physics queries to validate:

1. A suitable obstacle exists ahead.
2. The obstacle height is within allowed limits.
3. The obstacle width is within allowed limits.
4. Sufficient clearance exists above the obstacle.
5. The traversal path is unobstructed.
6. A valid landing surface exists.
7. The destination has sufficient character clearance.

Use actual collision-constrained traversal.

Do not teleport through solid geometry.

Do not allow vaulting through locked encounter doors
or facility perimeter walls.

Cancel or reject the vault when validation fails.

A basic visual traversal is sufficient initially.
Production vault animations are deferred.

## Energy Integration

Reuse the existing Energy resource.

Do not introduce a separate stamina resource.

Energy can eventually govern sprinting, jumping,
vaulting, dodging, and other physical abilities.

Jump and vault costs require gameplay balancing.

Avoid unnecessarily punishing ordinary exploration.

## Enemy Projectile Avoidance

Jumping must move the player's actual hurtbox vertically.

A low projectile should pass beneath the player when
there is sufficient geometric clearance.

A projectile intersecting an airborne player must still
apply damage.

Do not implement an arbitrary immunity window.

## Enemy Navigation

Initial enemies may remain ground-based.

Avoid introducing unreachable positions that allow
players to safely eliminate all enemies indefinitely.

Possible future solutions:

- Ranged enemies.
- Jump-capable enemies.
- Explicit traversal links.
- Alternate navigation routes.

Do not implement all of these preemptively.

## Camera

Retain the fixed-angle orthographic camera.

Evaluate whether vertical camera movement should be
smoothed or limited during jumps.

Avoid unnecessary camera bobbing or aiming instability.

## Out of Scope

- Wall running.
- Double jumping.
- Wall jumping.
- Climbing arbitrary surfaces.
- Grappling hooks.
- Complex parkour.
- Precision platforming.
- Moving platforms.
- Advanced animation-driven traversal.
