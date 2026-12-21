# BLACKSITE - Project Status

[WPN-009](tickets/in-progress/BLACKSITE-WPN-009.md) awaits playtesting of randomized enemy flames and stream momentum.
[VFX-005](tickets/in-progress/BLACKSITE-VFX-005.md) awaits visual review of the wall cap flicker fix.
[VFX-004](tickets/in-progress/BLACKSITE-VFX-004.md) awaits visual review of environmental and optional enemy flashlight shadows.
[VFX-003](tickets/in-progress/BLACKSITE-VFX-003.md) awaits review of the 105° melee slash and 2-unit reach.
[INPUT-002](tickets/in-progress/BLACKSITE-INPUT-002.md) awaits playtesting of dash evasion, smaller jets, lower hover and removal of the window glow.
[INPUT-001](tickets/in-progress/BLACKSITE-INPUT-001.md) awaits playtesting of arrow key movement.
[WPN-003](tickets/in-progress/BLACKSITE-WPN-003.md) awaits review of the compact drum launcher, icon and cursor-targeted arcs.
[WPN-006](tickets/in-progress/BLACKSITE-WPN-006.md) awaits playtesting of radial explosions.
[WPN-008](tickets/in-progress/BLACKSITE-WPN-008.md) awaits playtesting of the four-shell shotgun.
[VFX-002](tickets/in-progress/BLACKSITE-VFX-002.md) awaits visual review of 1.3-second enemy emergence.
[UI-002](tickets/in-progress/BLACKSITE-UI-002.md) awaits visual review of enemy damage numbers.
[UI-001](tickets/in-progress/BLACKSITE-UI-001.md) awaits review of the blue reload cursor and gun sounds.
[AUDIO-003](tickets/in-progress/BLACKSITE-AUDIO-003.md) awaits listening review of melee hit audio.
[ART-009](tickets/in-progress/BLACKSITE-ART-009.md) awaits visual review of actor shadows.
[PHYS-011](tickets/in-progress/BLACKSITE-PHYS-011.md) awaits playtesting of cabinet jumps.
[ART-008](tickets/in-progress/BLACKSITE-ART-008.md) awaits visual and cover checks for waist-high desks.
[SET-001](tickets/completed/BLACKSITE-SET-001.md) is approved. Settings are available from preparation and Escape pause. Preferences last until reload.
[ART-007](tickets/in-progress/BLACKSITE-ART-007.md) awaits review of the [Turtle-tops concept and palette](TURTLE_TOPS.md).
[VFX-001](tickets/in-progress/BLACKSITE-VFX-001.md) awaits visual review of combat particles and blood splatters.
[ART-006](tickets/in-progress/BLACKSITE-ART-006.md) awaits visual review of taller walls and the player highlight.
[BAL-002](tickets/in-progress/BLACKSITE-BAL-002.md) awaits validation of 108 pistol reserve rounds.
[AUDIO-002](tickets/in-progress/BLACKSITE-AUDIO-002.md) awaits listening review of the lower wall impact tone.
[BAL-001](tickets/in-progress/BLACKSITE-BAL-001.md) awaits playtesting of 35 Spitter and 20 Crawler damage.
[ART-005](tickets/in-progress/BLACKSITE-ART-005.md) awaits visual and listening review of player damage feedback.
[ART-004](tickets/in-progress/BLACKSITE-ART-004.md) awaits visual and audio review of the Spitter and wet spit projectile.
[AUDIO-001](tickets/in-progress/BLACKSITE-AUDIO-001.md) awaits listening review of the softened Crawler swoosh.
[CAM-001](tickets/in-progress/BLACKSITE-CAM-001.md) awaits review of an additional 10% zoom on Standard.
[LOOT-001](tickets/in-progress/BLACKSITE-LOOT-001.md) awaits human validation of need-based enemy drops.
[ART-003](tickets/in-progress/BLACKSITE-ART-003.md) awaits human validation of Crawler attack facing after deployment and restart.
[DEPLOY-001](tickets/in-progress/BLACKSITE-DEPLOY-001.md) awaits portfolio validation.

## Phase 3 — Inventory and weapon customization

The game opens preparation for a generated two-floor expedition. Use ?fixed=1 for the original map.
One 60 Hz simulation drives combat, waves and Shift dash (3 units in 0.2 s for 25 Energy).
The HUD shows Energy, drops can restore it and results count dashes.
Clear required encounters, then press E on Final’s extraction ring.
Victory and defeat allow restart. Rapier resolves player and
Crawler movement, projectile hits and melee visibility. Navigation remains planar.
Space jumps cost 10 Energy. Entry has a ramp, deck, stairs and a
yellow-banded obstacle for optional 15 Energy vaults.

The [collision audit and height revision](tickets/completed/BLACKSITE-AUDIT-001.md)
are approved. Crawlers reach 1.20 units. ART-006 raises walls and gates to
2.40 units and adds a highlight where they obscure the player.
The robot samples the held pistol or rifle muzzle and aims at the cursor surface.
Review the feel before revising the aiming requirements.

## Player model

[ART-001](tickets/completed/BLACKSITE-ART-001.md) is approved.
[ART-002](tickets/in-progress/BLACKSITE-ART-002.md) awaits human validation.
The default robot shows worn gear and the selected weapon. Check grip
alignment, quick melee, switching and armor during movement. Use `?robot=0`
for the original Meshy comparison.

## Handoff

[Phase 3C](ROADMAP.md#phase-3c--turtle-tops-boss-production) is planned.
Its first ticket is [BOSS-001](tickets/backlog/BLACKSITE-BOSS-001.md) after
ART-007 review. Dedicated boss arenas are approved for planning at 8–10 units of
vertical clearance. Regular rooms retain their 4-unit limit.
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
WPN-001 awaits review of pistol presentation and aiming. BAL-002 sets 12 loaded and 108 reserve rounds.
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

The grenade launcher and explosion checkpoint passed TypeScript and 232 focused tests.
The preceding baseline passed 433 tests and both builds. Earlier default
parallel runs timed out in main.test.ts.
No gameplay blocker recorded. Player shots sample enemies once per tick.
Vite flags the main game chunk at 1.78 MB gzipped. Check startup on target devices.
