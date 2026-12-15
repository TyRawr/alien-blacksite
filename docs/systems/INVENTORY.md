# Inventory System

Status: Deferred until Phase 3

## Planned Features

- Slot-based inventory
- Equipment loadouts with possible Energy and mobility modifiers
- Stackable consumables
- Unique weapon instances
- Weapon attachments
- Item rarity
- Temporary expedition inventory
- Persistent equipment stash

## Constraints

- Inventory rules must be independent of UI.
- Unique equipment must have stable identifiers.
- Item definitions and item instances must be separate.
- Persistent reward commits must prevent duplication.

## Implementation

Deferred.

### Phase 1 resource pickups (approved design)

Health, reserve ammo and Energy apply directly on proximity.
They occupy no inventory slots. Ground pickups survive room changes
within the expedition and disappear on collection or restart.
See [Combat](COMBAT.md#enemy-drops) for values and limits.
