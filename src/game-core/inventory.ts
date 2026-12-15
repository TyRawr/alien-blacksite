import type { AttachmentSlot } from "./items";
import type { EquipmentRoll } from "./rarity";

export const startingBackpack = { width: 8, height: 6 } as const;

export type Destination = { x: number; y: number; rotate?: boolean };

interface Size {
  width: number;
  height: number;
}

export type ItemDefinition = Size & (
  | { kind: "equipment" }
  | { kind: "consumable" | "material"; stackLimit: number }
);

type EquipmentItem = { readonly definition: string; readonly instanceId: string } & Partial<EquipmentRoll>;

export type InventoryItem =
  | EquipmentItem & { attachments?: Partial<Record<AttachmentSlot, EquipmentItem>> }
  | { definition: string; quantity: number };

type Placement = Size & { x: number; y: number; item: InventoryItem };

function positive(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export function createInventory(definitions: Readonly<Record<string, ItemDefinition>>,
  { width, height }: Size = startingBackpack) {
  if (!positive(width) || !positive(height) || !Number.isSafeInteger(width * height))
    throw new RangeError("Invalid backpack dimensions");
  const catalog = new Map(Object.entries(structuredClone(definitions)));
  for (const [key, def] of catalog) {
    if (!key.trim() || !positive(def.width) || !positive(def.height) ||
      (def.kind !== "equipment" && !positive(def.stackLimit)))
      throw new RangeError(`Invalid item definition: ${key}`);
  }
  const slots: Placement[] = [];

  function fits(x: number, y: number, w: number, h: number, ignore?: Placement) {
    return Number.isSafeInteger(x) && Number.isSafeInteger(y) && x >= 0 && y >= 0 &&
      x + w <= width && y + h <= height && slots.every(s => s === ignore ||
        x + w <= s.x || s.x + s.width <= x || y + h <= s.y || s.y + s.height <= y);
  }

  // Prefer the authored orientation, then try a quarter turn.
  function space(def: Size) {
    const sizes = [[def.width, def.height]];
    if (def.width !== def.height) sizes.push([def.height, def.width]);
    for (const [w, h] of sizes) {
      if (w > width || h > height) continue;
      for (let y = 0; y <= height - h; y++) {
        for (let x = 0; x <= width - w; x++) {
          if (fits(x, y, w, h)) return { x, y, width: w, height: h };
        }
      }
    }
  }

  function equipmentSpot(item: InventoryItem, { x, y, rotate }: Destination) {
    const def = catalog.get(item.definition);
    if (def?.kind !== "equipment") return;
    const w = rotate ? def.height : def.width;
    const h = rotate ? def.width : def.height;
    if (fits(x, y, w, h)) return { x, y, width: w, height: h };
  }

  // Return the unplaced quantity. Invalid requests fail before any mutation.
  function add(item: InventoryItem, destination?: Destination): number {
    const def = catalog.get(item.definition);
    if (!def) throw new RangeError("Unknown item");
    if (def.kind === "equipment") {
      if (!("instanceId" in item) || "quantity" in item || !item.instanceId.trim())
        throw new RangeError("Expected unique equipment");
      if (slots.some(s => "instanceId" in s.item && s.item.instanceId === item.instanceId))
        throw new RangeError("Duplicate equipment ID");
      const spot = destination ? equipmentSpot(item, destination) : space(def);
      if (!spot) return 1;
      slots.push({ ...spot, item: structuredClone(item) });
      return 0;
    }
    if (destination) throw new RangeError("Only equipment supports directed placement");
    if (!("quantity" in item) || "instanceId" in item || !positive(item.quantity))
      throw new RangeError("Invalid stack quantity");
    let remaining = item.quantity;
    for (const slot of slots) {
      if (slot.item.definition !== item.definition || !("quantity" in slot.item)) continue;
      const amount = Math.min(remaining, def.stackLimit - slot.item.quantity);
      slot.item.quantity += amount;
      remaining -= amount;
      if (!remaining) return 0;
    }
    while (remaining) {
      const spot = space(def);
      if (!spot) break;
      const quantity = Math.min(remaining, def.stackLimit);
      slots.push({ ...spot, item: { definition: item.definition, quantity } });
      remaining -= quantity;
    }
    return remaining;
  }

  // Any occupied cell selects the whole footprint.
  function at(x: number, y: number) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) return;
    return slots.find(s => x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height);
  }

  function remove(x: number, y: number, quantity = 1): InventoryItem {
    const slot = at(x, y);
    if (!slot || !positive(quantity)) throw new RangeError("Invalid removal");
    const { item } = slot;
    const available = "quantity" in item ? item.quantity : 1;
    if (quantity > available) throw new RangeError("Insufficient quantity");
    if (quantity === available) slots.splice(slots.indexOf(slot), 1);
    else if ("quantity" in item) item.quantity -= quantity;
    return "quantity" in item ? { definition: item.definition, quantity } : item;
  }

  function canMove(x: number, y: number, toX: number, toY: number, rotate = false) {
    const slot = at(x, y);
    if (!slot) return false;
    const w = rotate ? slot.height : slot.width;
    const h = rotate ? slot.width : slot.height;
    return fits(toX, toY, w, h, slot);
  }

  function move(x: number, y: number, toX: number, toY: number, rotate = false) {
    if (!canMove(x, y, toX, toY, rotate)) return false;
    const slot = at(x, y)!;
    const w = rotate ? slot.height : slot.width;
    const h = rotate ? slot.width : slot.height;
    Object.assign(slot, { x: toX, y: toY, width: w, height: h });
    return true;
  }

  // Update the stored item without changing its anchor, orientation or insertion order.
  function setAttachments(instanceId: string, attachments: Partial<Record<AttachmentSlot, EquipmentItem>>) {
    const host = slots.find(s => "instanceId" in s.item && s.item.instanceId === instanceId)?.item;
    if (!host || !("instanceId" in host)) throw new RangeError("Missing attachment host");
    if (Object.keys(attachments).length) host.attachments = structuredClone(attachments);
    else delete host.attachments;
  }

  // Try a compact layout off to the side. A greedy pass may fail on a tight pack.
  function sort(): boolean {
    const next = createInventory(Object.fromEntries(catalog), { width, height });
    const ordered = [...slots].sort((a, b) => b.width * b.height - a.width * a.height ||
      a.item.definition.localeCompare(b.item.definition));
    for (const slot of ordered) if (next.add(slot.item)) return false;
    slots.splice(0, slots.length, ...next.slots);
    return true;
  }

  return { width, height, add, remove, equipmentSpot, canMove, move, sort, setAttachments, get slots() { return structuredClone(slots); } };
}
