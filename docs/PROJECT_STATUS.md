# BLACKSITE - Project Status

## Phase 2 — Grid-based procedural floor generation (planned)

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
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

Latest approved ticket is [BLACKSITE-COMBAT-001 — Player Melee Attack](tickets/completed/BLACKSITE-COMBAT-001.md).
Press F to strike toward the mouse without spending ammo or Energy.
No active tickets or pending ticket reviews.

The standalone Phase 1B pass was skipped. Continue regression testing
and balance review within gameplay tickets. The fixed facility remains
the default. All ten [Phase 2 tickets](ROADMAP.md) are in the backlog.

Next recommended ticket is [BLACKSITE-GEN-001 — Seeded generation and versioning](tickets/backlog/BLACKSITE-GEN-001.md).

No technical blocker recorded. Player shots sample enemies once per tick.
Vite flags the main game chunk at 1.91 MB gzipped. Check startup on target devices.
