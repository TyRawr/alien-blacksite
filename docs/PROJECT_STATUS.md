# BLACKSITE - Project Status

[DEPLOY-001](tickets/in-progress/BLACKSITE-DEPLOY-001.md) awaits portfolio validation.

## Phase 3 — Inventory and weapon customization

The game opens preparation for a generated two-floor expedition. Use ?fixed=1 for the original map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear required encounters, then press E on Final’s extraction ring.
Victory and defeat allow restart. Rapier resolves player and
Crawler movement, projectile hits and melee visibility. Navigation remains planar.
Space jumps cost 10 Energy. Entry has a ramp, deck, stairs and a
yellow-banded obstacle for optional 15 Energy vaults.

The [collision audit and height revision](tickets/completed/BLACKSITE-AUDIT-001.md)
are approved. Crawlers, walls and gates reach 1.20 units above the floor.
The robot samples the held pistol or rifle muzzle and aims at the cursor surface.
Review the feel before revising the aiming requirements.

## Player model

[ART-001](tickets/completed/BLACKSITE-ART-001.md) is approved.
[ART-002](tickets/in-progress/BLACKSITE-ART-002.md) awaits human validation.
The default robot shows worn gear and the selected weapon. Check grip
alignment, quick melee, switching and armor during movement. Use `?robot=0`
for the original Meshy comparison.

## Handoff
[INV-015](tickets/in-progress/BLACKSITE-INV-015.md) awaits human validation of the full backpack cheat (`?cheat=1`).

Phase 1A.6 is complete. [PHYS-010](tickets/completed/BLACKSITE-PHYS-010.md)
and [Enemy Attacks](tickets/completed/BLACKSITE-010.md) have human approval.

With a blade equipped, press F to strike toward the mouse without spending ammo or Energy.

The standalone Phase 1B pass was skipped. Continue regression testing
and balance review within gameplay tickets.
See the [Phase 2 tickets](ROADMAP.md).

Phase 2 is complete. Phase 3 is approved through
[INV-011](tickets/completed/BLACKSITE-INV-011.md), including all inventory revisions.
[INV-012](tickets/in-progress/BLACKSITE-INV-012.md) is awaiting human validation.
Check victory and defeat reports, secured kit restoration and stash rewards.
[INV-013](tickets/in-progress/BLACKSITE-INV-013.md) is awaiting human validation of the starter kit and reduced rarity rates.
Compare direct and optional routes on seeds 42 and 11 for time, damage and upgrade pacing.
Next after approval is [INV-014](tickets/backlog/BLACKSITE-INV-014.md).
[Phase 3A](ROADMAP.md#phase-3a--weapons-and-hit-feedback) has five planned
weapon types starting with [WPN-001](tickets/in-progress/BLACKSITE-WPN-001.md).
[Attachment tickets](ROADMAP.md#weapon-attachment-tickets), shared explosion physics and throwable grenades are in backlog.
WPN-001 awaits human validation of pistol presentation, aiming and the 12 loaded plus 36 reserve rounds.
Preparation pairs Loadout and backpack with a 12×14 stash.
Fresh deployments start with a common pistol selected, a knife and an empty backpack. Two crates and two optional rooms fund 18 scrap.
Open Market & Workshop from preparation or the report. Trades update the secured kit for restart.
Tab shows pending and secured funds.

Tab pauses play for the backpack, equipment and customization. Drag to equip,
swap, unequip or install attachments. Drop or release outside the inventory
window to leave items on the floor. E recovers them before departure.
Gear retains its identity, attachments and ammunition across floor changes.

The phase chip is available at the market. Loot tuning is provisional.

Equipment bonuses apply in play. Accuracy and legendary effects remain inactive.

All 415 tests and both production and physics builds passed. Earlier default
parallel runs timed out in main.test.ts.
No gameplay blocker recorded. Player shots sample enemies once per tick.
Vite flags the main game chunk at 1.77 MB gzipped. Check startup on target devices.
