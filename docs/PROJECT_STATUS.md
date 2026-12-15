# BLACKSITE - Project Status

## Phase 1A.6 — Physics and constrained traversal

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
Victory and defeat allow restart. Rapier resolves flat player and
Crawler movement, projectile hits and melee visibility. Navigation remains planar.
Traversal and generated floors are planned.

The [collision audit and height revision](tickets/completed/BLACKSITE-AUDIT-001.md)
are approved. Crawlers, walls and gates reach 1.20 units above the floor.
The projectile center is at 0.90. Jump containment remains deferred.

## Outstanding human review

The latest approved milestone is [PHYS-003](tickets/completed/BLACKSITE-PHYS-003.md),
player and Crawler movement.
The active ticket, [PHYS-004](tickets/in-progress/BLACKSITE-PHYS-004.md),
is implemented and awaits human validation. All 173 tests and both
production builds passed. Check shots against cover and locked doors,
four-hit Crawler kills, melee evasion and wall obstruction.
[010](tickets/in-progress/BLACKSITE-010.md) still needs separate review
of enemy attacks and player health.

## Next steps

After PHYS-004 approval, scope PHYS-005 for gravity, grounding and jumping.
Recheck wall and gate containment before allowing vertical traversal.
See the [roadmap](ROADMAP.md).

No technical blocker recorded. Moving targets are sampled once per tick.
Vertical combat cases use synthetic poses. Vite flags the main game
chunk at 1.91 MB gzipped. Check startup on target devices.
