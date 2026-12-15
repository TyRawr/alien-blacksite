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
- [ ] [BLACKSITE-INV-008 — Equipment stat bonuses](tickets/backlog/BLACKSITE-INV-008.md)
- [ ] [BLACKSITE-INV-009 — Credits, scrap and upgrade cores](tickets/backlog/BLACKSITE-INV-009.md)
- [ ] [BLACKSITE-INV-010 — Selling, dismantling and upgrading](tickets/backlog/BLACKSITE-INV-010.md)
- [ ] [BLACKSITE-INV-011 — Stash and expedition preparation](tickets/backlog/BLACKSITE-INV-011.md)
- [ ] [BLACKSITE-INV-012 — Extraction rewards and death penalties](tickets/backlog/BLACKSITE-INV-012.md)
- [ ] [BLACKSITE-INV-013 — Loot distribution and economy balancing](tickets/backlog/BLACKSITE-INV-013.md)
- [ ] [BLACKSITE-INV-014 — Expedition lifecycle validation](tickets/backlog/BLACKSITE-INV-014.md)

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
- Boss encounters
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
