# BLACKSITE-WPN-006 — Shared explosion physics

## Status

Backlog

## Dependencies

[Physics](../../systems/PHYSICS.md) and [combat](../../systems/COMBAT.md).
Consumers are the [launcher](BLACKSITE-WPN-003.md) and [throwable grenade](BLACKSITE-WPN-007.md).

## Objective and requirements

Resolve a blast once at its world-space origin on the shared 60 Hz step.
Use Rapier to find affected bodies in three dimensions, account for each
body’s extent and test obstruction by solid scenery. Deduplicate bodies
with multiple colliders. Define boundary and partial-cover behavior before
implementation. Handle impact points on surfaces without the surface
blocking the entire blast.

Keep radius, damage and displacement rules in gameplay data. Prototype
radial knockback through existing collision-aware movement and review
falloff, self-effects and eligible actors before enabling them. Preserve
the launcher's proposed flat damage and single burst. Keep particles and
sound in the renderer. Exclude destruction and simulated debris.

## Acceptance criteria and validation

- [ ] Test center, boundary, outside, raised and shielded actors, thin walls, locked gates, simultaneous blasts and an empty blast.
- [ ] Verify each eligible actor is affected once per blast. Check zero-distance stability and that displacement cannot push actors through solids.
- [ ] Compare outcomes at 30, 60 and 120 render FPS. Review visible radius, cover behavior and displacement on the fixed map.
