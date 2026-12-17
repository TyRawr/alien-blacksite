# Inventory System

## Phase 3 design

The backpack model, catalog, rarity rolls, paused inventory UI and combat loadouts are implemented.
See the [delivery order](../ROADMAP.md#phase-3--inventory-and-weapon-customization).

### Backpack and equipment

The equipped backpack determines the grid. Start with 8 columns and 6 rows. No weight or durability. Allow rotation,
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
Share reserves by ammo category. Sidearms share 108 reserve rounds per deployment. Reloads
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
then closes the panel. Esc during gameplay opens a pause dialog. A fresh session starts
with only a common pistol in slot 3 and a common knife (blade) in slot 4.
The pistol is selected. Both primary slots and the worn backpack are empty.
Restart restores the prepared session kit.
The HUD brackets the
selected slot. Floor transitions retain selection, gear, magazines and
reserves.

Drag gear from the grid onto a specific equipment row. Green indicates an
empty compatible slot. Amber previews a swap that returns the previous item
to the backpack. Red rejects an incompatible drop. Esc cancels the drag.
Drag from the Equipment rail to the grid to unequip at the previewed
location. R rotates the footprint. Blocked placements and unused areas
inside the window leave the item equipped. Double-click still uses automatic placement.

Choose Drop or release a dragged backpack or equipped item outside the
inventory window to leave it nearby on the current floor. The amber outline
signals a ground drop. Esc cancels the drag. Drop preserves the entire
stack or item, including attachments. Discard deletes the expedition copy after confirmation.
The secured original remains protected. Recover dropped items with E before leaving the floor.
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

The rifle supports optic and chip slots. The sidearm
supports an optic. The 1×1 phase chip is available at the market. Occupied
slots require removal before replacement. A full pack blocks removal.

Installed attachments travel inside their host through swaps, sorting
and floor changes. They keep their IDs and rolls and occupy no separate
backpack cells. Remove them before discarding the host. Esc returns to
inventory and Tab resumes play.

The optic adds 2 percentage points of critical chance to the equipped
weapon. The rifle phase chip adds 5% reload speed. These base bonuses are
provisional. See [equipment stats](#equipment-stats-inv-008) for stacking
and the [attachment decisions](../ROADMAP.md#weapon-attachment-decisions)
for planned slots, including the visual-only laser.

### Robot equipment display

The robot wears equipped helmets, vests and boots. Its back carries an
energy core and one relay per occupied accessory slot. The active pistol
or rifle displays its installed optic. The rifle also displays its phase
chip. Selecting the blade or performing quick melee shows the blade.
Quick melee returns to the selected item after the strike. Removing an
item clears its mount. Packed and inactive weapons stay hidden.

### Ground loot and supply crates

Each floor has one nonblocking supply crate near arrival. E opens it once
and reveals a rolled item. Optional rooms add guaranteed equipment at the
existing reward point while preserving the proximity pickup. Ordinary
enemy defeats have a separate provisional 10% chance to drop equipment,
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
values in [0, 1) as the second argument to roll gear. Crawler equipment,
supply crates and optional room gear use the same distribution. Common
is 92.46%, uncommon 5%, rare 2%, epic 0.5% and legendary 0.04%.
These chances apply after an equipment drop is selected. Field kits
have no rarity. The starting pistol is always common. Select 0, 1,
2, 3 or 3 distinct category-compatible bonuses respectively, each worth
1–5 points. Legendary gear also stores a category-specific effect.
Transfers preserve the roll. The panel shows combined bonuses.

### Equipment stats (INV-008)

The inventory footer previews equipped defenses and Energy. Inspect a weapon
to preview it with installed attachments and equipped accessories. Changes
apply on resume, direct ground equip, selection and floor entry. Recompute
from base values each time. Higher caps grant no free health or Energy.
Lower caps clamp current values. Sprint speed, costs, thresholds and delay
remain unchanged.

Provisional base bonuses are 1 armor for helmets, 2 armor for vests, 5 health
capacity for boots, 10 Energy capacity for cores, 1 Energy/s for relays,
and the [attachment bonuses](#customization) listed above.
Add rolls and installed mods to these values. Armor subtracts flat damage
with a minimum of one for hits of at least one. Damage, capacity and regen
use flat points. Critical hits deal double damage. Reach and speed use
percentage increases. Reload changes preserve fractional progress.
Quick strikes use the blade independently of firearm selection.
Accuracy has no spread model to modify. Accuracy and named legendary effects
remain inactive and are labeled in inspection.

### Expedition resources (INV-009)

Tab shows pending and secured credits, scrap and upgrade cores. The HUD
queues reward messages for two active seconds each. Results show the run
total, including the extraction award on victory. These provisional amounts
are defined in `src/game-core/resources.ts`.

| Event | Pending reward |
| --- | --- |
| Open a supply crate | 3 scrap |
| Enter an optional loot room for the first time | 6 scrap |
| Clear a required encounter | 25 credits |
| Clear a multi-wave encounter | 1 upgrade core |
| Successfully collect or directly equip rare, epic or legendary ground loot | 1 upgrade core |
| Extract successfully | 50 credits and 1 upgrade core |

Required multi-wave clears earn both rewards. Each source pays once per
floor and room or item ID. Player drops never qualify. Stackable scrap
is a backpack material, separate from resource balances.
Balances and event history carry to the next floor. Restart clears the run.
Secured funds start at zero. Extraction adds the run payout to these balances.

### Session market and workshop (INV-010)

Open Market & Workshop from preparation or the victory or defeat report. The session starts
with one secured starter kit and zero funds. The market trades spare equipment
in that kit. Equipped gear, stacks and pending expedition loot are excluded.
Sales and dismantling require confirmation and reject hosts with attachments.
The next expedition uses a copy of the updated kit. Restart keeps trades and
secured funds. Reloading the page starts a new session.

Provisional prices and upgrade costs live in `src/game-core/market.ts`.
Buy common equipment with credits. A purchase needs room for the whole item.
Selling pays 40%, 60%, 80%, 100% or 120% of the common price, rounded down,
from common to legendary. Dismantling yields 2, 4, 6, 8 or 10 scrap respectively.
Legendary salvage also returns one upgrade core.

Each upgrade adds one point to the displayed attribute, preserving the item's
identity, rarity and other rolls. The first two levels cost 2 and 4 scrap.
The third and final level costs 12 scrap and 4 upgrade cores. An upgrade
requires no additional pack space.

### Session stash and preparation (INV-011)

Preparation opens before the first deployment. The player can return from
either report via Prepare Expedition. Esc from preparation returns to an
open report. Restart Expedition deploys the current kit directly.

Preparation groups Loadout and the worn backpack on the left. The right
side holds a 12×14 session stash. The equipped Field Pack starts at 8×6.
The stash starts with a 10×7 Cargo Pack. These sizes are provisional.
Select the spare pack and choose Equip backpack, or drag it onto the
backpack heading. The previous bag takes the spare's 2×3 folded footprint.
Both packs retain their identities. Switching keeps current items in their
cells and rejects the switch if anything extends beyond the new grid.
Bags cannot be nested. Stash contents stay at base.

Drag between either grid and Loadout to equip, swap or return items to
specific cells. R rotates held or selected items. Esc cancels a drag.
Select an item for transfer actions. Transfers to a specific location
require the entire item or stack to fit. Automatic transfers can move
part of a stack and report the amount. Pack stored gear before trading it.
Start selects the opening weapon slot. An empty selection falls back to
the first equipped weapon or unarmed if all four are empty.

Deploy copies only the secured loadout and backpack. Health and Energy start
at their effective caps. Floor changes retain current values. Expedition
changes stay separate from the secured kit. New loot banks into the stash.
The stash, selected slot, kit and funds are isolated per page session.

The preparation and raid grids use the same layout. Deployment retains
backpack dimensions, item positions and orientation.

### Expedition outcomes (INV-012)

The lift carries the active loadout, backpack, ammunition and pending
rewards. It pays nothing. The expedition has a single outcome across floors.
On successful extraction the existing extraction bonus is included in the
banked total. All pending credits, scrap and upgrade cores become available
to the session market and workshop. Death forfeits pending balances.

New items still carried or equipped at extraction go to the stash. Gear
retains IDs, rolls, upgrades and any newly acquired attachments on new hosts.
A new mod mounted on a protected item banks separately. Secured mods return
to the prepared kit. Only newly acquired units of mixed stacks bank. Loot
left on the floor or discarded is excluded. If a find cannot fit, it remains
secured in the session. Free space and choose Claim secured loot in preparation.

Both results restore the pre-deployment kit, including replaced or dropped
property, and remove temporary equipment bonuses. The report lists banked
or forfeited gains and the secured balance at finish. Restart clears the report
and run totals. Reloading the page clears the entire session.
