# BLACKSITE-WPN-007 — Throwable grenade

## Status

Backlog

## Dependencies

[Shared explosion physics](../in-progress/BLACKSITE-WPN-006.md), [inventory](../../systems/INVENTORY.md)
and [physics](../../systems/PHYSICS.md).

## Objective and requirements

Prototype a limited throwable in preparation without changing the starting
kit. Review input, inventory placement, count, throw range, fuse, bounce
and blast settings before implementation. Keep the launcher’s first-impact
orb behavior separate.

Aim toward the cursor and simulate the throw with gravity and swept
collision on the fixed step. Evaluate a limited bounce and settling on
floors, ramps and steps. Use one shared blast at the final simulated
position. Drive the visible arc, fuse feedback and detonation from game
state. Define what happens on floor departure before implementation.

## Acceptance criteria and validation

- [ ] Check an open throw, short throw, wall, gate, ledge, ramp and raised platform. Verify the rendered grenade follows its collision path.
- [ ] One accepted throw consumes one item and detonates once. Rejected input costs nothing. Check empty inventory, pause, restart and floor changes.
- [ ] Compare trajectory and detonation timing at 30, 60 and 120 render FPS. Playtest warning readability and blast feedback.
