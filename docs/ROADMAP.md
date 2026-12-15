# BLACKSITE - Development Roadmap

Checked items have human approval for the listed scope. See
[project status](PROJECT_STATUS.md) for outstanding reviews.

## Phase 1 — Original combat prototype

The fixed expedition is playable. Original 013–015 and 017–019 were
approved. Original 020 still needs human validation. Their revisions
are tracked separately below.

- [ ] BLACKSITE-001: Initialize project
- [x] BLACKSITE-002: Create isometric camera
- [x] BLACKSITE-003: Create graybox environment
- [x] BLACKSITE-004: Implement player movement
- [x] BLACKSITE-005: Implement mouse aiming
- [x] BLACKSITE-006: Implement projectile firing
- [x] BLACKSITE-007: Implement wall collisions
- [x] BLACKSITE-008: Create basic enemy entity
- [x] BLACKSITE-009: Implement enemy pursuit
- [ ] BLACKSITE-010: Implement enemy attacks
- [ ] BLACKSITE-010A: Enemy aggression and damage response (awaiting human validation)
- [x] BLACKSITE-011: Player death and encounter restart
- [x] BLACKSITE-012: Ammunition and reloading
- [x] BLACKSITE-016: Modular room templates

## Phase 1A — Energy and sprint migration

- [x] BLACKSITE-013: Validate one shared 60 Hz simulation clock
- [x] BLACKSITE-014: Implement Energy and Shift sprinting
- [ ] BLACKSITE-015: Display Energy and sprint status in the combat HUD
- [ ] BLACKSITE-017: Preserve Energy across three connected rooms
- [ ] BLACKSITE-018: Keep wave delays on the shared simulation clock
- [ ] BLACKSITE-019: Use Energy pickups alongside health and ammunition
- [ ] BLACKSITE-020: Report sprint duration and validate extraction and restart

Review existing integration against each revised ticket, close gaps and
validate each revision before the atmosphere pass.

## Phase 1A.5 — Atmosphere & Lighting Pass

Give the existing facility an unsettling sci-fi mood through pools of
cold light, dark recesses and restrained emergency accents. Keep playable
routes and threats readable. This is an initial visual pass on existing
rooms. Final environment art and production effects remain in Phase 5.

- [ ] [BLACKSITE-014A: Lighting Foundation Pass](tickets/backlog/BLACKSITE-014A.md)
- [ ] [BLACKSITE-014B: Environmental Atmosphere Pass](tickets/backlog/BLACKSITE-014B.md)
- [ ] [BLACKSITE-014C: Player Flashlight](tickets/backlog/BLACKSITE-014C.md)
- [ ] [BLACKSITE-014D: Visual Readability Pass](tickets/backlog/BLACKSITE-014D.md)

Keep visual state in the renderer. Lighting must leave simulation,
input, Energy and enemy perception unchanged. Review all three rooms
in motion and during combat before Phase 1A.6. Use Babylon.js features.
This pass requires neither custom shaders nor Rapier.

## Phase 1A.6 — Rapier 3D proof of concept, physics migration and constrained vertical traversal

Follow [ADR-002](decisions/ADR-002-CONSTRAINED-3D.md). Audit collision
after lighting. The following items are provisional. Validate Rapier 3D
in PHYS-001 before finalizing the remaining migration.

1. PHYS-001 — Test Rapier 3D integration, packaging and headless fixed stepping.
2. PHYS-002 — Build static 3D room colliders.
3. PHYS-003 — Migrate player and enemy movement.
4. PHYS-004 — Migrate projectile and melee hits to 3D and verify flat-ground parity.
5. PHYS-005 — Add gravity, grounding and jumping.
6. PHYS-006 — Support authored platforms, ramps and stairs.
7. PHYS-007 — Add contextual vaulting.
8. PHYS-008 — Validate horizontal aiming at varying elevations.
9. PHYS-009 — Prototype a jumpable enemy projectile.
10. PHYS-010 — Run regression tests and remove superseded collision code.

## Phase 1B — Complete gameplay regression testing and balancing

The player can explore three connected rooms, fight enemies,
sprint using Energy, collect basic loot, extract after clearing both
encounters, review results and restart after victory or defeat.

Repeat this loop after all migrations. Check combat timing, collision,
vertical movement, aiming, lighting, HUD readability, Energy balance and
restart performance. Play at least three successful expeditions and one
defeat. Review enjoyment and balance with a human before approving Phase 2.

## Phase 2 — Grid-based procedural floor generation

Generate discrete floors deterministically by seed and version. Place
standard rectangular room footprints on each floor’s XZ occupancy grid.
Connect compatible door sockets and use explicit floor transitions.
Keep authored vertical features within bounded room envelopes. Validate
connectivity, spawn clearance and traversal to every required objective,
transition and extraction point. See [floor generation](systems/FLOOR_GENERATION.md).

- Seeded generation
- Room graph generation
- Modular room templates
- Navigation validation
- Encounter generation
- Extraction rooms

## Phase 3 — Inventory and weapon customization

- Inventory
- Loot rarity
- Equipment
- Weapon customization
- Expedition lifecycle
- Extraction and death penalties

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
