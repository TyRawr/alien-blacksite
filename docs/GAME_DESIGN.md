# BLACKSITE - Game Design Document

Version: 0.1
Status: Pre-production

## Vision

A single-player isometric science-fiction RPG shooter
inspired by Alien Swarm (2010), combining tactical combat,
bullet time, procedural dungeon crawling, and roguelite
character progression.

## Core Design Pillars

1. Responsive, skill-based combat.
2. Player-controlled bullet time.
3. Procedurally generated interconnected rooms.
4. Meaningful equipment and character progression.
5. Low operational infrastructure costs.

## Core Gameplay Loop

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
- Ammunition and reloading
- Enemy pursuit and attacks
- Player-controlled bullet time
- Regenerating Chronal Energy

## Procedural Generation

Facilities consist of interconnected modular rooms.

Generation must support:

- Deterministic seeds
- Room templates
- Door connection points
- Navigable geometry
- Enemy spawn locations
- Loot placement
- Entry and extraction rooms
- Layout validation

## RPG Systems

- Character experience and progression
- Skill trees
- Inventory management
- Equipment rarity
- Weapon attachments
- Character skins
- Achievements

## Roguelite Rules

- Expeditions contain temporary progression.
- Successful extraction secures eligible loot.
- Death removes unextracted loot.
- Previously banked equipment is retained.
- Persistent progression requires an active subscription.

## Business Model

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
- One bullet-time ability
- Basic health and ammunition
- Victory, death, and restart conditions

## Open Design Questions

- Final visual style
- Final game engine selection
- Expedition length
- Character progression balancing
- Subscription cancellation behavior
- Final death penalties
- Long-term content scope
