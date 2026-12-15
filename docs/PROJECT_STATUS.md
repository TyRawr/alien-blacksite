# BLACKSITE - Project Status

## Phase 1A.6 — Physics and constrained traversal

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
Victory and defeat allow restart. Collision uses XZ geometry.
Rapier, vertical traversal and generated floors are planned.

The [collision audit and height revision](tickets/completed/BLACKSITE-AUDIT-001.md)
are approved. Crawlers, walls and gates reach 1.20 units above the floor.
The projectile center is at 0.90. Jump containment remains deferred.

## Outstanding human review

Original prototype tickets 001 (browser startup) and 010 (enemy attacks
and player health) still need separate human validation.

## Next steps

No active ticket. Next recommended ticket is PHYS-001, an isolated Rapier 3D proof of
concept. Rapier is not installed. The [roadmap](ROADMAP.md) places
full regression and balancing after constrained traversal, then
grid-based floor generation after human approval.

No technical blocker recorded. Vite warns about a minified chunk over
500 kB. The [3D migration](ARCHITECTURE.md#planned-constrained-3d-migration)
requires replacing planar collision and validating Rapier 3D first.
