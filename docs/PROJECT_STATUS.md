# BLACKSITE — Project status

**Phase 3 · Inventory and weapon customization** · Updated 2026-12-23

The playable combat prototype runs a generated two-floor expedition at 60 Hz.
Phase 2 is complete. Phase 3 has approval through [INV-011](tickets/completed/BLACKSITE-INV-011.md).
The latest approved ticket is [SET-001](tickets/completed/BLACKSITE-SET-001.md).
Settings, secured gear and market balances last until reload.

[VFX-008](tickets/in-progress/BLACKSITE-VFX-008.md) awaits visual review of steam vents on `?fixed=1`.

[ART-011](tickets/in-progress/BLACKSITE-ART-011.md) awaits review of light side-route panels in the first enemy room on seed 1234.

[ART-010](tickets/in-progress/BLACKSITE-ART-010.md) awaits visual review of recessed wall panels.

## December 21 changes

- Lab rooms gained waist-high desks, jumpable cabinets, wall lights and actor shadows.
  Flashlights respect walls and gates. Enemy shadow casting is optional.
- Arrow keys join WASD. Shift spends 25 Energy to [dash](systems/ENERGY.md)
  through enemies and incoming fire for 3 units in 0.2 seconds.
- The [arsenal](systems/COMBAT.md) now includes a four-shell shotgun, a drum
  launcher with cursor-targeted arcs and radial knockback, and a flamethrower
  with up to three burn stacks. Reload progress circles the cursor. Damage
  numbers appear over targets.
- Enemies materialize in blue-green beams and brighten before attacking. Crawlers step into
  swipes. Knockback that moves a winding-up enemy restarts its attack timer.
- New audio covers laser shots, sustained flame, melee swings and hits, jetpack launches
  and distinct enemy deaths. The [hitbox overlay](../README.md#playtest-options)
  shows bodies, cover and attacks.

[SPAWN-001](tickets/in-progress/BLACKSITE-SPAWN-001.md) awaits playtesting of the 3-unit buffer and stationary teleport arrival.

[VFX-007](tickets/in-progress/BLACKSITE-VFX-007.md) awaits playtesting of staggered arrivals and the simpler beam.

[AUDIO-007](tickets/in-progress/BLACKSITE-AUDIO-007.md) awaits listening review of simultaneous and staggered teleports.

[AUDIO-008](tickets/in-progress/BLACKSITE-AUDIO-008.md) awaits listening review of preparation and raid music.

[INPUT-003](tickets/in-progress/BLACKSITE-INPUT-003.md) awaits review of jump thrusters and the takeoff sound.

[UI-003](tickets/in-progress/BLACKSITE-UI-003.md) awaits visual review of the FPS display.

## Awaiting human validation

Use the [active tickets](tickets/in-progress/) for individual checks and history.
Start with `?fixed=1&cheat=1&hitboxes=1`, then repeat without overlays.

| Playtest | Tickets |
| --- | --- |
| Dash through enemies and shots, jump onto cabinets, check zoom and lighting | INPUT-001–002, PHYS-011, CAM-001, ART-006, ART-008–009, VFX-004–005 |
| Compare attack outlines, swipe timing, knockback, burn, blasts and reload feedback | DEBUG-001, VFX-001–003, VFX-006, WPN-001, WPN-003, WPN-006, WPN-008–010, UI-001–002 |
| Check equipment alignment, enemy facing, damage feedback and sound levels during group kills | ART-002–005, AUDIO-001–006, BAL-001–002 |
| Compare direct and optional routes on seeds 42 and 11, then verify rewards, kit restoration and restart | INV-012–013, INV-015, LOOT-001 |
| Review the [Turtle-tops concept](TURTLE_TOPS.md) and portfolio deployment separately | ART-007, DEPLOY-001 |

## Handoff

**Next** after inventory review is [INV-014](tickets/backlog/BLACKSITE-INV-014.md).
[Phase 3C](ROADMAP.md#phase-3c--turtle-tops-boss-production) starts with
[BOSS-001](tickets/backlog/BLACKSITE-BOSS-001.md) after ART-007 approval.
Boss arenas have 8–10 units of planned clearance. Regular rooms retain 4.

**Checks** passed for 127 focused tests across 13 files and the production
build including TypeScript. No known gameplay blocker. Limit test workers to
two if the client integration test times out.

**Open issues** include planar enemy navigation, once-per-tick enemy sampling
for player shots, provisional loot balance and inactive accuracy and legendary
effects. Vite reports a large main bundle (1.81 MB gzip). Check startup on target devices.
