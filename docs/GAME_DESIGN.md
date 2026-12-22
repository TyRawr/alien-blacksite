# BLACKSITE - Game Design Document

Version: 0.1
Status: Shared clock and sprint validated. See [project status](PROJECT_STATUS.md).

## Vision

A single-player isometric science-fiction RPG shooter
inspired by Alien Swarm (2010), combining tactical combat,
Energy-based sprinting, procedural dungeon crawling, and roguelite
character progression.

## Core Design Pillars

1. Responsive, skill-based combat.
2. Tactical movement and Energy management.
3. Procedurally generated interconnected rooms.
4. Meaningful equipment and character progression.
5. Low operational infrastructure costs.

## Planned core gameplay loop

1. Prepare character and equipment.
2. Enter a procedurally generated facility.
3. Explore rooms and defeat enemies.
4. Collect equipment and resources.
5. Complete objectives or reach extraction.
6. Bank eligible rewards.
7. Customize equipment and character.
8. Begin another expedition.

## Combat

- Isometric camera
- WASD movement
- Mouse-based aiming
- Projectile-based weapon combat
- Press F to strike toward the mouse without spending ammunition or Energy
- Ammunition and reloading
- Enemy pursuit and attacks
- Hold Shift while moving to sprint using regenerating Energy
- One shared 60 Hz simulation clock for combat and movement

Sprint increases player movement speed only. Standing still costs nothing.
Depletion requires releasing and pressing Shift again. See [Energy](systems/ENERGY.md)
for balance, collision and recovery. The game remains single-player.
Possible future multiplayer support is outside the current scope.

## Transition audio

Every player-facing gameplay transition needs a synchronized sound cue.
Plan the cue alongside the visual effect for arrivals, departures, transformations,
boss phase changes and room or floor transitions. Keep each transition readable
with sound muted. Check timing and volume both alone and during combat.
See [combat audio](systems/COMBAT.md#combat-audio) for the teleport example.

## Planned constrained 3D combat

Keep the fixed isometric Babylon.js view and horizontal mouse aim.
After the lighting and flashlight pass, validate Rapier 3D as the
preferred [physics](systems/PHYSICS.md) option under
[ADR-002](decisions/ADR-002-CONSTRAINED-3D.md). The prototype still
uses planar collision. Future [shots](systems/AIMING.md) leave the
actual muzzle horizontally. Projectile and melee hits depend on 3D
geometry. A jump clears a low shot only if the hurtbox clears it.

[Traversal](systems/TRAVERSAL.md) adds grounded jumps, ramps, steps,
platforms and contextual vaulting within authored rooms. Test Space
priority and possible Energy costs. Keep mandatory routes accessible
without precision jumps. Cooperative play remains a future possibility.

## Procedural generation

Expeditions start with two generated floors connected by a lift. The
three-room regression map retains fixed connections. Phase 2 places standard
rectangular rooms on a separate XZ occupancy grid for each discrete
floor. Match door sockets, bound authored verticality within each room
and use explicit transitions between floors. Validate required routes
against player capabilities. See [floor generation](systems/FLOOR_GENERATION.md).

Generation must support:

- Deterministic seeds
- Room templates
- Door connection points
- Navigable geometry
- Enemy spawn locations
- Loot placement
- Entry and extraction rooms
- Layout validation

## Planned RPG Systems

- Character experience and progression
- Skill trees with Energy and mobility progression
- Inventory management
- Equipment rarity
- Weapon attachments
- Character skins
- Achievements

## Planned Roguelite Rules

- Expeditions contain temporary progression.
- Successful extraction secures eligible loot.
- Death removes unextracted loot.
- Previously banked equipment is retained.
- Persistent progression requires an active subscription.

## Planned Business Model

Free players can access core gameplay with temporary
session-based progression.

A $5/month subscription enables persistent progression,
cloud saves, equipment storage, cosmetics, and achievements.

Supabase provides persistent storage and authentication.

Subscription implementation is deferred until core gameplay
has been validated.

## Initial Prototype

- One playable character
- One weapon
- One enemy archetype
- Three connected rooms
- Shift sprint and a configurable Energy resource
- Basic health and ammunition
- Victory, death, and restart conditions

## Open Design Questions

- Final visual style
- Rapier 3D feasibility and elevated aiming feel
- Expedition length
- Character progression balancing
- Subscription cancellation behavior
- Final death penalties
- Long-term content scope
