# BLACKSITE - Development Roadmap

Checked items have human approval for the listed scope. See
[project status](PROJECT_STATUS.md) for outstanding reviews.

## Phase 1 — Original combat prototype

The fixed expedition has human approval.

- [x] BLACKSITE-001: Initialize project
- [x] BLACKSITE-002: Create isometric camera
- [x] BLACKSITE-003: Create graybox environment
- [x] BLACKSITE-004: Implement player movement
- [x] BLACKSITE-005: Implement mouse aiming
- [x] BLACKSITE-006: Implement projectile firing
- [x] BLACKSITE-007: Implement wall collisions
- [x] BLACKSITE-008: Create basic enemy entity
- [x] BLACKSITE-009: Implement enemy pursuit
- [x] BLACKSITE-010: Implement enemy attacks
- [x] BLACKSITE-010A: Enemy aggression and damage response
- [x] BLACKSITE-011: Player death and encounter restart
- [x] BLACKSITE-012: Ammunition and reloading
- [x] BLACKSITE-016: Modular room templates

## Phase 1A — Energy and sprint migration

- [x] BLACKSITE-013: Validate one shared 60 Hz simulation clock
- [x] BLACKSITE-014: Implement Energy and Shift sprinting
- [x] BLACKSITE-015: Display Energy and sprint status in the combat HUD
- [x] BLACKSITE-017: Preserve Energy across three connected rooms
- [x] BLACKSITE-018: Keep wave delays on the shared simulation clock
- [x] BLACKSITE-019: Use Energy pickups alongside health and ammunition
- [x] BLACKSITE-020: Report sprint duration and validate extraction and restart

Phase 1A is complete. All seven revisions have human approval.

## Phase 1A.5 — Atmosphere & Lighting Pass

Give the existing facility an unsettling sci-fi mood through pools of
cold light, dark recesses and restrained emergency accents. Keep playable
routes and threats readable. This is an initial visual pass on existing
rooms. Final environment art and production effects remain in Phase 5.

- [x] [BLACKSITE-014A: Lighting Foundation Pass](tickets/completed/BLACKSITE-014A.md)
- [x] [BLACKSITE-014B: Environmental Atmosphere Pass](tickets/completed/BLACKSITE-014B.md)
- [x] [BLACKSITE-014C: Player Flashlight](tickets/completed/BLACKSITE-014C.md)
- [x] [BLACKSITE-014D: Visual Readability Pass](tickets/completed/BLACKSITE-014D.md)

Keep visual state in the renderer. Lighting must leave simulation,
input, Energy and enemy perception unchanged. Review all three rooms
in motion and during combat before Phase 1A.6. Use Babylon.js features.
This pass requires neither custom shaders nor Rapier.

## Phase 1A.6 — Rapier 3D proof of concept, physics migration and constrained vertical traversal

Follow [ADR-002](decisions/ADR-002-CONSTRAINED-3D.md). The [collision audit](tickets/completed/BLACKSITE-AUDIT-001.md)
and grounded height revision are approved. PHYS-001 through PHYS-010 are approved.

1. [PHYS-001](tickets/completed/BLACKSITE-PHYS-001.md) — Rapier 3D integration, packaging and headless fixed stepping. Approved.
2. [PHYS-002](tickets/completed/BLACKSITE-PHYS-002.md) — Static 3D room colliders. Approved.
3. [PHYS-003](tickets/completed/BLACKSITE-PHYS-003.md) — Player and enemy movement. Approved.
4. [PHYS-004](tickets/completed/BLACKSITE-PHYS-004.md) — 3D projectile and melee hits. Approved.
5. [PHYS-005](tickets/completed/BLACKSITE-PHYS-005.md) — Add gravity, grounding and jumping. Approved.
6. [PHYS-006](tickets/completed/BLACKSITE-PHYS-006.md) — Authored platforms, ramps and stairs. Approved.
7. [PHYS-007](tickets/completed/BLACKSITE-PHYS-007.md) — Contextual vaulting. Approved.
8. [PHYS-008](tickets/completed/BLACKSITE-PHYS-008.md) — Horizontal aiming at varying elevations. Approved.
9. [PHYS-009](tickets/completed/BLACKSITE-PHYS-009.md) — Jumpable enemy projectile prototype. Approved.
10. [PHYS-010](tickets/completed/BLACKSITE-PHYS-010.md) — Regression tests and collision cleanup. Approved.

## Phase 1B — Standalone regression and balancing pass skipped

- [x] [BLACKSITE-COMBAT-001 — Player Melee Attack](tickets/completed/BLACKSITE-COMBAT-001.md)

The standalone pass was skipped by decision. Continue regression checks,
playtesting and balance adjustments within gameplay tickets throughout
development. The previously proposed expedition count is no longer a gate.

## Phase 2 — Grid-based procedural floor generation

Generate discrete floors deterministically by seed and version. Place
standard rectangular room footprints on each floor’s XZ occupancy grid.
Connect compatible door sockets and use explicit floor transitions.
Keep authored vertical features within bounded room envelopes. Validate
connectivity, spawn clearance and traversal to every required objective,
transition and extraction point. See [floor generation](systems/FLOOR_GENERATION.md).

- [x] [BLACKSITE-GEN-001 — Seeded generation and versioning](tickets/completed/BLACKSITE-GEN-001.md)
- [x] [BLACKSITE-GEN-002 — Room footprints, sockets and rotation](tickets/completed/BLACKSITE-GEN-002.md)
- [x] [BLACKSITE-GEN-003 — Seeded room graphs and progression routes](tickets/completed/BLACKSITE-GEN-003.md)
- [x] [BLACKSITE-GEN-004 — Grid placement and door connections](tickets/completed/BLACKSITE-GEN-004.md)
- [x] [BLACKSITE-GEN-005 — Floor connectivity and traversal validation](tickets/completed/BLACKSITE-GEN-005.md)
- [x] [BLACKSITE-GEN-006 — Encounter, loot and lighting placement](tickets/completed/BLACKSITE-GEN-006.md)
- [x] [BLACKSITE-GEN-007 — Playable generated floor and extraction](tickets/completed/BLACKSITE-GEN-007.md)
- [x] [BLACKSITE-GEN-008 — Explicit floor transitions and expedition state](tickets/completed/BLACKSITE-GEN-008.md)
- [x] [BLACKSITE-GEN-009 — Seed regression and failure handling](tickets/completed/BLACKSITE-GEN-009.md)
- [x] [BLACKSITE-GEN-010 — Generated expeditions as the default game](tickets/completed/BLACKSITE-GEN-010.md)

## Phase 3 — Inventory and weapon customization

- [x] [BLACKSITE-INV-001 — Expedition inventory slots and stacking](tickets/completed/BLACKSITE-INV-001.md)
- [x] [BLACKSITE-INV-002 — Item definitions and equipment instances](tickets/completed/BLACKSITE-INV-002.md)
- [x] [BLACKSITE-INV-003 — Loot rarity and randomized attributes](tickets/completed/BLACKSITE-INV-003.md)
- [x] [BLACKSITE-INV-004 — Backpack UI and item interactions](tickets/completed/BLACKSITE-INV-004.md)
- [x] [BLACKSITE-INV-005 — Equipment slots and loadouts](tickets/completed/BLACKSITE-INV-005.md)
- [x] [BLACKSITE-INV-006 — Equipment drops and supply crates](tickets/completed/BLACKSITE-INV-006.md)
- [x] [BLACKSITE-INV-007 — Weapon customization and attachments](tickets/completed/BLACKSITE-INV-007.md)
- [x] [BLACKSITE-INV-008 — Equipment stat bonuses](tickets/completed/BLACKSITE-INV-008.md)
- [x] [BLACKSITE-INV-009 — Credits, scrap and upgrade cores](tickets/completed/BLACKSITE-INV-009.md)
- [x] [BLACKSITE-INV-010 — Selling, dismantling and upgrading](tickets/completed/BLACKSITE-INV-010.md)
- [x] [BLACKSITE-INV-011 — Stash and expedition preparation](tickets/completed/BLACKSITE-INV-011.md)
- [ ] [BLACKSITE-INV-012 — Extraction rewards and death penalties](tickets/in-progress/BLACKSITE-INV-012.md)
- [ ] [BLACKSITE-INV-013 — Loot distribution and economy balancing](tickets/in-progress/BLACKSITE-INV-013.md)
- [ ] [BLACKSITE-INV-014 — Expedition lifecycle validation](tickets/backlog/BLACKSITE-INV-014.md)

## Phase 3A — Weapons and hit feedback

Plan five playable weapons before persistent progression. Review the proposed
art, firing sounds, hit markers and base stats in each ticket before implementation.
Keep the common pistol and knife as the starting kit. Broader audio and content
work remains in Phase 5.

- [ ] [BLACKSITE-WPN-001 — Pistol](tickets/in-progress/BLACKSITE-WPN-001.md)
- [ ] [BLACKSITE-WPN-002 — Assault rifle](tickets/backlog/BLACKSITE-WPN-002.md)
- [ ] [BLACKSITE-WPN-003 — Grenade launcher](tickets/in-progress/BLACKSITE-WPN-003.md)
- [ ] [BLACKSITE-WPN-004 — Flamethrower](tickets/backlog/BLACKSITE-WPN-004.md)
- [ ] [BLACKSITE-WPN-005 — Sniper rifle with enemy penetration](tickets/backlog/BLACKSITE-WPN-005.md)

Sniper rounds pass through enemies and stop at solid scenery. Chance-based
penetration for other firearms remains a proposal for review.

### Explosions and throwables

- [ ] [BLACKSITE-WPN-006 — Shared explosion physics](tickets/in-progress/BLACKSITE-WPN-006.md)
- [ ] [BLACKSITE-WPN-007 — Throwable grenade](tickets/backlog/BLACKSITE-WPN-007.md)

### Weapon attachment decisions

Phase 3A plans seven attachment slots for each of the five preliminary
weapons. The existing rifle phase chip stays compatible alongside these
slots. See [current customization rules](systems/INVENTORY.md#customization)
for what players can equip today.

Players aim with the cursor and have no separate aim-down-sights mode.
Optics reward precision through critical hit chance without changing the
camera. The laser answers a different question — where will this shot land?
It provides visual information only. Players can use both together.

| Slot | Intended role | Design considerations |
| --- | --- | --- |
| Optic | Critical hit chance | Keep the existing pistol and rifle bonus. Review how bursts, pulses and piercing shots roll critical hits. |
| Barrel | Damage and projectile speed | For the flamethrower, evaluate reach and damage per pulse. |
| Muzzle | Recoil and spread | Evaluate the initial disturbance from firing. |
| Grip | Accuracy while moving | Compare moving fire with stationary fire, including strafing. |
| Magazine | Capacity and reload speed | Use fuel capacity and refill time for the flamethrower. Preserve ammunition when changing capacity. |
| Stock | Recoil recovery | Evaluate how quickly aim settles between shots without changing firing cadence. |
| Laser | Visible trajectory and impact point | No stat bonus, target assistance or change to collision rules. |

The planned laser follows the animated weapon with a thin, translucent red
beam and a small dot at the predicted contact. Update it while moving and
turning, including across elevation changes. Respect cover and each weapon’s
hit rules. A sniper beam continues through enemies to the terminal surface.
A launcher shows the orb’s first contact. A flamethrower shows only the
centerline of the stream. Hide the laser on unequip or pause.

These roles guide playtesting. Bonus values and weapon-specific exceptions
remain open for review. Accuracy currently has no spread model. The slot
tickets do not authorize adding random deviation, recoil or aim lag.
Keep the existing straight projectile path unless a separate change is approved.

### Weapon attachment tickets

Each cell tracks one weapon and slot. The two existing optic slots need
compatibility checks. New slots reuse the current customization controls,
item identity and floor transfer rules.

| Slot | Pistol | Assault rifle | Grenade launcher | Flamethrower | Sniper rifle |
| --- | --- | --- | --- | --- | --- |
| Optic | [ATT-001](tickets/backlog/BLACKSITE-ATT-001.md) | [ATT-002](tickets/backlog/BLACKSITE-ATT-002.md) | [ATT-003](tickets/backlog/BLACKSITE-ATT-003.md) | [ATT-004](tickets/backlog/BLACKSITE-ATT-004.md) | [ATT-005](tickets/backlog/BLACKSITE-ATT-005.md) |
| Barrel | [ATT-006](tickets/backlog/BLACKSITE-ATT-006.md) | [ATT-007](tickets/backlog/BLACKSITE-ATT-007.md) | [ATT-008](tickets/backlog/BLACKSITE-ATT-008.md) | [ATT-009](tickets/backlog/BLACKSITE-ATT-009.md) | [ATT-010](tickets/backlog/BLACKSITE-ATT-010.md) |
| Muzzle | [ATT-011](tickets/backlog/BLACKSITE-ATT-011.md) | [ATT-012](tickets/backlog/BLACKSITE-ATT-012.md) | [ATT-013](tickets/backlog/BLACKSITE-ATT-013.md) | [ATT-014](tickets/backlog/BLACKSITE-ATT-014.md) | [ATT-015](tickets/backlog/BLACKSITE-ATT-015.md) |
| Grip | [ATT-016](tickets/backlog/BLACKSITE-ATT-016.md) | [ATT-017](tickets/backlog/BLACKSITE-ATT-017.md) | [ATT-018](tickets/backlog/BLACKSITE-ATT-018.md) | [ATT-019](tickets/backlog/BLACKSITE-ATT-019.md) | [ATT-020](tickets/backlog/BLACKSITE-ATT-020.md) |
| Magazine | [ATT-021](tickets/backlog/BLACKSITE-ATT-021.md) | [ATT-022](tickets/backlog/BLACKSITE-ATT-022.md) | [ATT-023](tickets/backlog/BLACKSITE-ATT-023.md) | [ATT-024](tickets/backlog/BLACKSITE-ATT-024.md) | [ATT-025](tickets/backlog/BLACKSITE-ATT-025.md) |
| Stock | [ATT-026](tickets/backlog/BLACKSITE-ATT-026.md) | [ATT-027](tickets/backlog/BLACKSITE-ATT-027.md) | [ATT-028](tickets/backlog/BLACKSITE-ATT-028.md) | [ATT-029](tickets/backlog/BLACKSITE-ATT-029.md) | [ATT-030](tickets/backlog/BLACKSITE-ATT-030.md) |
| Laser | [ATT-031](tickets/backlog/BLACKSITE-ATT-031.md) | [ATT-032](tickets/backlog/BLACKSITE-ATT-032.md) | [ATT-033](tickets/backlog/BLACKSITE-ATT-033.md) | [ATT-034](tickets/backlog/BLACKSITE-ATT-034.md) | [ATT-035](tickets/backlog/BLACKSITE-ATT-035.md) |

## Phase 3B — Basic settings menu

Planned for preparation and in-game pause. Preview changes immediately
and offer a reset to defaults. Keep this phase independent of game saves.

- Audio — Master volume, mute and separate sliders for gameplay effects
  (weapons, enemies and VFX sounds), menu sounds, music and ambience.
- Camera — Zoom presets and follow smoothing. Keep the current isometric
  angle and use the current zoom as the default.
- UI — HUD scale, crosshair size and a toggle for control hints.
- Visual effects — Reduce screen flashes while keeping attack cues readable.

Check that menu clicks cannot fire weapons, zoom preserves cursor aiming
and the HUD fits at each scale. Exclude save/load and progression controls.

## Phase 3C — Turtle-tops boss production

Use Turtle-tops to establish a [repeatable boss workflow](BOSS_PRODUCTION.md).
Start from the [concept and palette](TURTLE_TOPS.md). Plan dedicated boss arenas
with 8–10 units of vertical clearance, a larger floor area, gradual camera
zoom-out on entry and custom lighting and effects. Preserve the 4-unit
envelope for regular rooms. The proxy supports early gameplay
work while the final art is in production. Dependencies are listed in each ticket.

### Reference and scale

- [ ] [BLACKSITE-BOSS-001 — Orthographic turnaround and scale study](tickets/backlog/BLACKSITE-BOSS-001.md)
- [ ] [BLACKSITE-BOSS-002 — Blender blockout and arena fit](tickets/backlog/BLACKSITE-BOSS-002.md)

### Model and materials

- [ ] [BLACKSITE-BOSS-003 — Anatomy and primary sculpt](tickets/backlog/BLACKSITE-BOSS-003.md)
- [ ] [BLACKSITE-BOSS-004 — Shell, rock armor and surface detail](tickets/backlog/BLACKSITE-BOSS-004.md)
- [ ] [BLACKSITE-BOSS-005 — Game mesh, UVs and bakes](tickets/backlog/BLACKSITE-BOSS-005.md)
- [ ] [BLACKSITE-BOSS-006 — Textures and emissive materials](tickets/backlog/BLACKSITE-BOSS-006.md)

### Rig and motion

- [ ] [BLACKSITE-BOSS-007 — Skeleton, controls and skin weights](tickets/backlog/BLACKSITE-BOSS-007.md)
- [ ] [BLACKSITE-BOSS-008 — Idle, walk and turn cycles](tickets/backlog/BLACKSITE-BOSS-008.md)
- [ ] [BLACKSITE-BOSS-009 — Jaw snap](tickets/backlog/BLACKSITE-BOSS-009.md)
- [ ] [BLACKSITE-BOSS-010 — Horn charge](tickets/backlog/BLACKSITE-BOSS-010.md)
- [ ] [BLACKSITE-BOSS-011 — Ground slam](tickets/backlog/BLACKSITE-BOSS-011.md)
- [ ] [BLACKSITE-BOSS-012 — Tail sweep](tickets/backlog/BLACKSITE-BOSS-012.md)
- [ ] [BLACKSITE-BOSS-013 — Roar, hit reaction, stagger and death](tickets/backlog/BLACKSITE-BOSS-013.md)

### Export and playable combat

- [ ] [BLACKSITE-BOSS-014 — GLB export and Babylon playback](tickets/backlog/BLACKSITE-BOSS-014.md)
- [ ] [BLACKSITE-BOSS-015 — Boss definition, movement and collision](tickets/backlog/BLACKSITE-BOSS-015.md)
- [ ] [BLACKSITE-BOSS-016 — Attack selection and damage timing](tickets/backlog/BLACKSITE-BOSS-016.md)
- [ ] [BLACKSITE-BOSS-017 — Connect the animated boss to combat](tickets/backlog/BLACKSITE-BOSS-017.md)
- [ ] [BLACKSITE-BOSS-018 — Attack cues, sound and impact effects](tickets/backlog/BLACKSITE-BOSS-018.md)

### Encounter and handoff

- [ ] [BLACKSITE-BOSS-019 — Arena and expedition integration](tickets/backlog/BLACKSITE-BOSS-019.md)
- [ ] [BLACKSITE-BOSS-020 — Playtest, optimize and archive the boss](tickets/backlog/BLACKSITE-BOSS-020.md)

## Phase 4 — Persistent RPG progression

- Character progression
- Skill trees including Energy and mobility progression
- Permanent inventory
- Authentication
- Supabase persistence
- Save/load validation

## Phase 5 — Content and presentation

- Additional weapons
- Additional enemies
- Additional boss encounters using the [Phase 3C workflow](BOSS_PRODUCTION.md)
- Skins
- Achievements
- Audio
- Environment artwork
- Visual effects

## Phase 6 — Commercial release

- Stripe subscriptions
- Subscription entitlements
- Account management
- Security validation
- Performance optimization
- Deployment
- Commercial playtesting

Phases 2 through 6 require refinement after the initial prototype.

## Future — Potential cooperative multiplayer

Requires separate approval. Keep the current game single-player.
