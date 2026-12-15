# BLACKSITE - Project Status

## Phase 3 — Inventory and weapon customization

The game starts a generated two-floor expedition. Use ?fixed=1 for the original map.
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

With a blade equipped, press F to strike toward the mouse without spending ammo or Energy.

The standalone Phase 1B pass was skipped. Continue regression testing
and balance review within gameplay tickets.
See the [Phase 2 tickets](ROADMAP.md).

Phase 2 is complete. Phase 3 is approved through
[INV-007](tickets/completed/BLACKSITE-INV-007.md), including all inventory revisions.
No ticket is active or awaiting human validation.

Tab pauses play for the backpack, equipment and customization. Drag to equip,
swap, unequip or install attachments. Drop or release outside the inventory
window to leave items on the floor. E recovers them before departure.
Gear retains its identity, attachments and ammunition across floor changes.

Next recommended ticket is [INV-008](tickets/backlog/BLACKSITE-INV-008.md)
for equipment stat bonuses. Awaiting authorization. Bonuses remain inactive.
The starter phase chip, slot choices and loot tuning are provisional.

All 365 tests passed with four workers and both builds passed. Earlier default
parallel runs timed out in main.test.ts.
No gameplay blocker recorded. Player shots sample enemies once per tick.
Vite flags the main game chunk at 1.94 MB gzipped. Check startup on target devices.
