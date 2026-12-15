# BLACKSITE - Project Status

## Phase 1B — Gameplay regression and balancing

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

Next recommended ticket is Phase 1B expedition regression and balance.
Play three successful expeditions and one defeat, then review combat
balance before Phase 2 procedural generation. See the [roadmap](ROADMAP.md).

No technical blocker recorded. Player shots sample enemies once per tick.
Vite flags the main game chunk at 1.91 MB gzipped. Check startup on target devices.
