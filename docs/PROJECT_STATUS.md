# BLACKSITE - Project Status

## Phase 1A.5 — Atmosphere and lighting

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
Victory and defeat allow restart. Collision uses XZ geometry.
Rapier, vertical traversal and generated floors are planned.

No active ticket. Most recently approved was
[014C — Player Flashlight](tickets/completed/BLACKSITE-014C.md).
The darker facility has room-specific lighting and an aim-following
beam that lights floors, walls, cover and Crawlers.

## Outstanding human review

Original prototype tickets 001 (browser startup) and 010 (enemy attacks
and player health) still need separate human validation.

## Next steps

Next is [014D — Visual Readability Pass](tickets/backlog/BLACKSITE-014D.md).

The [roadmap](ROADMAP.md) then schedules
1A.6 physics proof of concept and constrained traversal, 1B full regression
and balancing, then Phase 2 grid-based floors after human approval.

No technical blocker recorded. Vite warns about a minified chunk over
500 kB. The [3D migration](ARCHITECTURE.md#planned-constrained-3d-migration)
requires replacing planar collision and validating Rapier 3D first.
