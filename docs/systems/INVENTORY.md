# Inventory System

## Phase 3 design

The backpack model, catalog, rarity rolls, paused inventory UI and combat loadouts are implemented.
See the [delivery order](../ROADMAP.md#phase-3--inventory-and-weapon-customization).

### Backpack and equipment

Start with 8 columns and 6 rows. No weight or durability. Allow rotation,
manual placement, automatic placement and sorting. Stack consumables and
materials. Equipment has stable instance IDs separate from definitions.

| Footprint | Items |
| --- | --- |
| 1×1 | Consumable, attachment, accessory, Energy core (provisional) |
| 2×1 | Sidearm, melee |
| 2×2 | Helmet, boots |
| 2×3 | Body armor |
| 4×2 | Large weapon |

Equip two interchangeable large weapons, one sidearm and one melee weapon.
Additional weapons take backpack space and cannot be selected until equipped.
Helmet, body armor, boots, Energy core and two accessories complete the ten slots.
Equipment supports classless builds through attributes, attachments and effects.
The Energy core uses a provisional 1×1 footprint. Numeric tuning remains open.

### Controls and feedback

Keep movement, sprint, jump, reload and interaction bindings. Select large
slots with 1/2, sidearm with 3 and melee with 4. Wheel cycles, Q returns to
the previous weapon. Left click attacks, right click is reserved for precision
aim or alternate action. F performs quick melee then returns to the selection.
Only one weapon is active. Switching takes 12 fixed ticks (0.2 seconds) and cancels an unfinished
reload without transferring rounds. Quick melee leaves the selection and
reload intact. Switch requests during a strike or switch are ignored.
Empty slots are skipped. Removing the active item selects the first occupied
weapon slot if available. Each instance retains its magazine.
Share reserves by ammo category. Sidearm reserves are unlimited but reloads
are required. Reserve Z/X for consumables, M for map and C for character.

Tab opens equipment, backpack and details side by side. Pause the entire
simulation including clocks and regeneration. Clear pending inputs and
discard paused time on resume. Esc closes the current panel or pauses.
Hover inspects, Shift-hover compares, left click selects, drag moves,
R rotates held items, right click opens actions, double click equips and
Shift-click transfers. Show placement validity, rarity borders, stat changes,
shortcut hints, new items and full-pack feedback. Confirm valuable discards.

Use dark charcoal, gunmetal, cyan highlights, angular panels, readable
condensed type, illustrated icons and brief transitions. Objectives go top
left, minimap top right, health (red), Energy (cyan), armor (steel blue)
and consumables bottom left, weapons and ammo bottom right. Use amber
warnings and visible labels alongside color. Keep the center clear except
for interaction prompts and minimal aiming feedback. Preserve access to
seed and version information when moving it into the expedition menu.

### Loot and progression

Alt highlights nearby loot. Prioritize in-range items near the cursor.
E collects gear, attachments and special consumables. Hold E to equip.
Keep lift and extraction prompts unambiguous. Ordinary enemies, optional
rooms and supply crates offer loot. Elite enemies and bosses are future
sources. Keep guaranteed optional rewards.

Common (white) has base stats, uncommon (green), rare (blue) and epic
(purple) add one, two and three bonuses respectively. Legendary (orange)
adds a unique effect alongside bonuses. Support compatible attachments
and upgrades. Tune rolls so complementary lower-tier items remain useful.

Between runs offer Deploy, Loadout, Stash, Workshop, Market, Character
and Settings in a menu. Sell loot for credits or dismantle it for scrap.
Credits from sales, extraction and objectives buy gear and supplies.
Scrap from salvage and exploration funds standard upgrades. Cores from
difficult encounters, rare loot and objectives fund advanced upgrades.
Prices, rewards and upgrade limits require balance testing.

Carry temporary inventory between floors. Extraction banks eligible loot
and resources once. Death forfeits unsecured finds, including newly equipped
loot. Protect previously secured gear and banked currency. Temporary bonuses
end either way. Phase 3 retains the stash and economy in memory between runs.
Permanent storage, character levels and skill trees belong to Phase 4.
Persistent reward commits must prevent duplication.

## Implemented backpack rules

`src/game-core/inventory.ts` uses zero-based cells, top-left anchors and
rectangular occupancy. Fill matching stacks in insertion order, then search
rows from the top left in the authored orientation before trying rotation.
Add returns the unplaced count. Invalid additions and removals throw without
mutation. Any occupied cell selects the item. Blocked moves return false.
Sort tries larger items first and preserves the original layout if repacking fails.

Tab opens the paused backpack. Esc dismisses a drag or context menu first,
then closes the panel. Esc during gameplay opens a pause dialog. The starter
set supports inspection, comparison and equipment transfers across floors.
Restart restores the set. The encounter owns the backpack and equipped gear.
The starter rifle and blade occupy slots 1 and 4. Equip the spare rifle
and pistol from the backpack to fill slots 2 and 3. The HUD brackets the
selected slot. Floor transitions retain selection, gear, magazines and
reserves. Attribute effects are pending.

Drag gear from the grid onto a specific equipment row. Green indicates an
empty compatible slot. Amber previews a swap that returns the previous item
to the backpack. Red rejects an incompatible drop. Esc cancels the drag.
Drag from the Equipment rail to the grid to unequip at the previewed
location. R rotates the footprint. Blocked placements and unused areas
inside the window leave the item equipped. Double-click still uses automatic placement.

Choose Drop or release a dragged backpack or equipped item outside the
inventory window to leave it nearby on the current floor. The amber outline
signals a ground drop. Esc cancels the drag. Drop preserves the entire
stack or item, including attachments. Discard permanently deletes an item
after confirmation. Recover dropped items with E before leaving the floor.
Partial pickups leave the remainder on the ground. Recovering your own
items does not increase the expedition pickup count.

### Customization

Drag a loose attachment over any cell of a weapon in the backpack or over
its equipment row. Green indicates a free compatible slot, red indicates
incompatibility and amber indicates an occupied slot. Releasing on a green
target installs the attachment without moving or rotating the host.
Blocked drops preserve both items. Dropping on free cells still moves the item.

Select Customize beside equipped gear or right-click a packed weapon and
choose Customize to inspect, install or remove attachments. Drag a card from
the right-hand list onto its matching slot or the large image on the left.
Drag an installed card back to the right-hand panel to remove it. Esc
cancels a drag. The Install and Remove buttons remain available.

The initial rifle supports optic and chip slots. The sidearm
supports an optic. The 1×1 phase chip is currently starter-only. Occupied
slots require removal before replacement. A full pack blocks removal.

Installed attachments travel inside their host through swaps, sorting
and floor changes. They keep their IDs and rolls and occupy no separate
backpack cells. Remove them before discarding the host. Esc returns to
inventory and Tab resumes play. Attribute effects are pending.

### Ground loot and supply crates

Each floor has one nonblocking supply crate near arrival. E opens it once
and reveals a rolled item. Optional rooms add guaranteed equipment at the
existing reward point while preserving the proximity pickup. Ordinary
enemy defeats have a separate provisional 20% chance to drop equipment,
an attachment or a field kit on reachable ground. Gear uses a dedicated
seeded stream and shares the backpack instance ID sequence across floors.

Alt marks gear within 8 units. Within 1.8 units and clear of obstructions,
the cursor selects the closest eligible item. Tap E to collect or hold for
30 simulation ticks to equip compatible gear. The hold locks onto one item
and cancels on pause, loss of reach or entry into a ready objective.
An available lift or extraction takes priority. A full pack leaves the
item on the ground if a displaced item cannot be stored. Collected gear
counts once toward the expedition pickup total. Uncollected loot stays
on its floor until departure. These distances and timings are provisional.

`src/game-core/items.ts` defines starter items. Field kits stack to 5 and scrap
to 99 in 1×1 cells. These limits and the scrap footprint are provisional.
Share one equipment factory per session across floors and containers. Each
item receives a sequential ID and its own attributes. Adding
gear snapshots its state. Removal returns that state with the original ID.

### Phase 1 resource pickups (approved design)

Health, reserve ammo and Energy apply directly on proximity.
They occupy no inventory slots. Ground pickups survive room changes
within the expedition and disappear on collection or restart.
See [Combat](COMBAT.md#enemy-drops) for values and limits.

### Equipment rolls

The factory creates common gear by default. Pass a random source returning
values in [0, 1) as the second argument to roll gear. Provisional chances
from common through legendary are 60%, 25%, 10%, 4% and 1%. Select 0, 1,
2, 3 or 3 distinct category-compatible bonuses respectively, each worth
1–5 points. Legendary gear also stores a category-specific effect.
Transfers preserve the roll. The panel displays the roll. Gameplay modifiers are pending.
