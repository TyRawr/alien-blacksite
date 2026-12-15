# BLACKSITE - Project Status

## Phase 1A complete — Phase 1A.5 ready to start

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
Victory and defeat allow restart. Lighting is still graybox. Collision
uses XZ geometry. Rapier, vertical traversal and generated floors are planned.

No ticket is active. The user approved 010A and 017–020, including
[expedition results and restart](tickets/completed/BLACKSITE-020.md).

## Outstanding human review

Original prototype tickets 001 (browser startup) and 010 (enemy attacks
and player health) still need separate human validation.

## Next steps

The next recommended ticket is [014A — Lighting Foundation Pass](tickets/backlog/BLACKSITE-014A.md).
It has not started.

The [roadmap](ROADMAP.md) then schedules 1A.5 lighting and flashlight,
1A.6 physics proof of concept and constrained traversal, 1B full regression
and balancing, then Phase 2 grid-based floors after human approval.

No technical blocker recorded. Vite warns about a minified chunk over
500 kB. The [3D migration](ARCHITECTURE.md#planned-constrained-3d-migration)
requires replacing planar collision and validating Rapier 3D first.
