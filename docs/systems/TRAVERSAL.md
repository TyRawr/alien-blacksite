# Vertical Traversal System

## Status

[PHYS-005](../tickets/completed/BLACKSITE-PHYS-005.md) implements jumping
and is approved. Space uses one press per
jump. Airborne presses are discarded. The player retains full air control,
with camera follow on XZ and the pointer plane at the last grounded height. The simulation uses the
proposed gravity, launch speed and cost below in `jumpConfig`. The 60 Hz
step yields about 1.23 units of rise.

[PHYS-006](../tickets/completed/BLACKSITE-PHYS-006.md) adds optional
traversal in Entry. A ramp rising along +X and two stair treads serve a
0.75-unit platform. Each riser is 0.25 units. Grounded autostep allows
up to 0.30 units. Walking off a high side starts a fall. Template checks
reserve headroom for the player and a full jump within four units and
require ground routes around the surfaces.

[PHYS-011](../tickets/in-progress/BLACKSITE-PHYS-011.md) adds ordinary jumps onto 0.92-unit cabinets. Players can stand, jump again or walk off. Props are decorative. Enemies still navigate around cabinets.

## Objective

Introduce limited vertical movement that improves combat,
exploration, and environmental interaction without turning
BLACKSITE into a precision platforming game.

## Supported Mechanics

- Walking.
- Dashing.
- Jumping.
- Landing.
- Falling.
- Walking onto small steps.
- Traversing ramps.
- Jumping onto low platforms.
- Jumping over enemy projectiles.
- Contextual vaulting over suitable obstacles.

## Controls

WASD or arrow keys:
- Existing horizontal movement.

Shift:
- Existing Energy-based dashing.

Space:
- Jump when grounded.
- Contextual vault when a valid obstacle is detected.

Mouse:
- Existing horizontal aiming.

Moving toward eligible cover gives vaulting priority. Test this choice
during play.

## Initial Balance Proposal

| Attribute | Proposed default |
|-----------|------------------|
| Walking speed | 5 units/s |
| Dash distance | 3 units in 0.2 s |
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

Reuse existing dash and game lifecycle state.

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

[PHYS-007](../tickets/completed/BLACKSITE-PHYS-007.md) adds the yellow-banded
barrier in Entry. From level ground, move toward its broad face within
0.5 units of capsule clearance and press Space. The route crosses straight
over the face in 27 ticks. Steering and dash resume after landing.
Aim and fire remain active. Stationary Space or an ineligible path gives
an ordinary jump. A valid vault requires 15 Energy and never falls back
to a cheaper jump when Energy is low.

Only marked static cover above step height, up to 1.2 units high and
1 unit thick, qualifies. Both ends must be on the base floor. The
simulation uses the proposed cost and duration in `vaultConfig`.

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

Energy governs dashing, jumping
and vaulting.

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
