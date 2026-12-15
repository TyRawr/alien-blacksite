# BLACKSITE - Project Status

## Phase 1A.6 — Physics and constrained traversal

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
Victory and defeat allow restart. Collision uses XZ geometry.
Rapier runs only in the isolated probe. Traversal and generated floors are planned.

The [collision audit and height revision](tickets/completed/BLACKSITE-AUDIT-001.md)
are approved. Crawlers, walls and gates reach 1.20 units above the floor.
The projectile center is at 0.90. Jump containment remains deferred.

## Outstanding human review

The latest approved ticket is [PHYS-002](tickets/completed/BLACKSITE-PHYS-002.md).

Original prototype tickets 001 (browser startup) and 010 (enemy attacks
and player health) still need separate human validation.

## Next steps

Scope PHYS-003 for player and enemy movement. Use the
[room query mask](systems/PHYSICS.md#static-room-colliders) to ignore open gates.
Retest seam drift, blocked sprint and enemy confinement. Keep hits on
the current solver until PHYS-004. See the [roadmap](ROADMAP.md).

No technical blocker recorded. The game retains its Vite chunk warning.
The separate probe adds a 1.67 MB gzipped physics chunk. Recheck startup
on target devices, floor contact drift and blocked sprint before adoption.
