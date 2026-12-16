import { backpackSizes, type PackItem, type createBackpack, type Cell } from "./backpack";
import { createInventory, type Destination, type InventoryItem } from "./inventory";
import { itemCatalog } from "./items";

export type Container = "pack" | "stash";
export function isPack(item: InventoryItem): item is PackItem {
  return "instanceId" in item && Object.hasOwn(backpackSizes, item.definition);
}

export function createPreparation(bag: ReturnType<typeof createBackpack>) {
  const folded = { kind: "equipment", width: 2, height: 3 } as const;
  const stash = createInventory({ ...itemCatalog, fieldPack: folded, cargoPack: folded },
    { width: 12, height: 14 });
  stash.add({ definition: "cargoPack", instanceId: "pack-cargo" }, { x: 10, y: 0 });

  function equipPack(cell: Cell) {
    const slot = stash.slots.find(s => s.x === cell.x && s.y === cell.y);
    if (!slot || !isPack(slot.item)) return "Select a backpack";
    const previous = bag.worn;
    const error = bag.changePack(slot.item);
    if (error) return error;
    stash.remove(cell.x, cell.y);
    // Both folded bags occupy the same footprint.
    stash.add(previous, { ...cell, rotate: slot.width !== folded.width });
    return "";
  }
  const overflow: InventoryItem[] = [];
  function deposit(item: InventoryItem) {
    const left = stash.add(item);
    if (left) overflow.push("quantity" in item ? { ...item, quantity: left } : structuredClone(item));
    return left;
  }

  function claim() {
    for (const item of overflow.splice(0)) deposit(item);
    return overflow.length ? "Make more space in the stash to claim remaining loot" : "Loot moved to stash";
  }

  let preferred = 0;

  function transfer(from: Container, cell: Cell, destination?: Destination) {
    const [source, target] = from === "pack" ? [bag.pack, stash] : [stash, bag.pack];
    const item = source.slots.find(s => s.x === cell.x && s.y === cell.y)?.item;
    if (!item) return "Item unavailable";
    if (isPack(item)) return "Equip this backpack instead";
    const count = "quantity" in item ? item.quantity : 1;
    const remaining = target.add(item, destination);
    if (remaining < count) source.remove(cell.x, cell.y, count - remaining);
    if (!remaining) return "";
    if (destination) return "Placement blocked";
    const name = from === "pack" ? "Stash" : "Backpack";
    return remaining === count ? name + " full" : name + " full · moved " + (count - remaining);
  }

  function storeEquipped(index: number, destination?: Destination) {
    const item = bag.equipped.get(index);
    if (!item) return "Empty slot";
    if (stash.add(item, destination)) return "Stash full";
    bag.equipped.delete(index);
    return "";
  }

  const selectable = (i: number) => i >= 0 && i < 4 && bag.equipped.has(i);
  return {
    stash, transfer, storeEquipped, equipPack, overflow, deposit, claim,
    select(index: number) {
      if (!selectable(index)) return "Select an equipped weapon";
      preferred = index;
      return "";
    },
    get selected() { return selectable(preferred) ? preferred : [0, 1, 2, 3].find(selectable) ?? -1; },
  };
}
export type Preparation = ReturnType<typeof createPreparation>;
