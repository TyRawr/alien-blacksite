# BLACKSITE - Project Status

## Phase 2 — Grid-based procedural floor generation

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear required encounters, then press E on Final’s extraction ring.
Victory and defeat allow restart. Rapier resolves player and
Crawler movement, projectile hits and melee visibility. Navigation remains planar.
Space jumps cost 10 Energy. Entry has a ramp, deck, stairs and a
yellow-banded obstacle for optional 15 Energy vaults.

The [collision audit and height revision](tickets/completed/BLACKSITE-AUDIT-001.md)
are approved. Crawlers, walls and gates reach 1.20 units above the floor.
Player shots launch 0.90 units above the player’s feet.

## Handoff

Phase 1A.6 is complete. [PHYS-010](tickets/completed/BLACKSITE-PHYS-010.md)
and [Enemy Attacks](tickets/completed/BLACKSITE-010.md) have human approval.

Press F to strike toward the mouse without spending ammo or Energy.

The standalone Phase 1B pass was skipped. Continue regression testing
and balance review within gameplay tickets. The fixed facility remains
the default. See the [Phase 2 tickets](ROADMAP.md).

Latest approved ticket is [GEN-007](tickets/completed/BLACKSITE-GEN-007.md).
Awaiting Human Validation — [GEN-008](tickets/in-progress/BLACKSITE-GEN-008.md) for floor transitions.

Test `?seed=3` through the blue lift and green extraction. Check resource
carryover, loading and restart. Use `?seed=11&floors=1` for one floor.
Next after approval is [GEN-009](tickets/backlog/BLACKSITE-GEN-009.md) for seed regression and failure handling.

All 309 tests passed with four workers and both builds passed. Earlier default
parallel runs timed out in main.test.ts. No gameplay blocker recorded. Player shots sample enemies once per tick.
Vite flags the main game chunk at 1.92 MB gzipped. Check startup on target devices.
