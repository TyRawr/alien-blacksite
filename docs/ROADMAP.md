# BLACKSITE - Development Roadmap

## Phase 1: Combat Prototype

Open boxes for 013–015 and 017–020 track revised work. Prior approvals
and reports apply to the original builds. The shared clock and sprint revisions await human validation.
The atmosphere pass remains in the backlog.

### Phase 1A — Combat and Mobility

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
- [ ] BLACKSITE-013: Validate one shared 60 Hz simulation clock (awaiting human validation)
- [ ] BLACKSITE-014: Implement Energy and Shift sprinting (awaiting human validation)

### Phase 1A.5 — Atmosphere & Lighting Pass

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
in motion and during combat before proceeding to Phase 1B.

### Phase 1B — HUD and Expedition Integration

- [ ] BLACKSITE-015: Display Energy and sprint status in the combat HUD
- [x] BLACKSITE-016: Modular room templates
- [ ] BLACKSITE-017: Preserve Energy across three connected rooms
- [ ] BLACKSITE-018: Keep wave delays on the shared simulation clock
- [ ] BLACKSITE-019: Use Energy pickups alongside health and ammunition
- [ ] BLACKSITE-020: Report sprint duration and validate extraction and restart

### Phase 1 Exit Criteria

The player can explore three connected rooms, fight enemies,
sprint using Energy, collect basic loot, extract after clearing both
encounters, review results and restart after victory or defeat.

Revalidate the complete loop after the mobility and lighting changes.

Human playtesting must validate the prototype before Phase 2.

## Phase 2: Procedural Facilities

- Seeded generation
- Room graph generation
- Modular room templates
- Navigation validation
- Encounter generation
- Extraction rooms

## Phase 3: Roguelite Systems

- Inventory
- Loot rarity
- Equipment
- Weapon customization
- Expedition lifecycle
- Extraction and death penalties

## Phase 4: Persistent RPG

- Character progression
- Skill trees including Energy and mobility progression
- Permanent inventory
- Authentication
- Supabase persistence
- Save/load validation

## Phase 5: Content and Presentation

- Additional weapons
- Additional enemies
- Boss encounters
- Skins
- Achievements
- Audio
- Environment artwork
- Visual effects

## Phase 6: Commercial Launch

- Stripe subscriptions
- Subscription entitlements
- Account management
- Security validation
- Performance optimization
- Deployment
- Commercial playtesting

Phases 2 through 6 require refinement after the initial prototype.
