# BLACKSITE-WPN-006 — Shared explosion physics

## Status

Awaiting Human Validation

## Dependencies

[Physics](../../systems/PHYSICS.md) and [combat](../../systems/COMBAT.md).
Consumers are the [launcher](BLACKSITE-WPN-003.md) and [throwable grenade](../backlog/BLACKSITE-WPN-007.md).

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

## Implementation and validation

The current request replaces flat damage with 100%–50% linear falloff and
enables enemy knockback. See PHYSICS.md and COMBAT.md for the inclusive
boundary, partial cover, zero-distance and self-effect decisions.
physics/explosion.ts uses Rapier overlaps, cover rays and per-enemy results.
game-core/projectiles.ts resolves damage and delegates pushing to movement.
The launcher is the only current consumer.

TypeScript and 226 focused tests passed including explosion.test.ts and
grenade-launcher.test.ts. Checked center, edge, elevation, duplicates,
solid cover, gates, simultaneous impacts, empty blasts and constrained push.
On the fixed map check enemies near walls and the edge of the amber ring.
The ring shows maximum extent and can extend beyond shielding cover.
