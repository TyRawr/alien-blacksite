import { createInventory, startingBackpack, type Destination, type InventoryItem } from "./inventory";
import { createEquipmentFactory, itemCatalog, type AttachmentSlot } from "./items";

export const sockets = [
  ["Primary I", "largeWeapon"], ["Primary II", "largeWeapon"],
  ["Sidearm", "sidearm"], ["Melee", "melee"], ["Helmet", "helmet"],
  ["Body armor", "bodyArmor"], ["Boots", "boots"], ["Energy core", "core"],
  ["Accessory I", "accessory"], ["Accessory II", "accessory"],
] as const;

export type Gear = Extract<InventoryItem, { instanceId: string }>;
export type Cell = { x: number; y: number };
export type Location = Cell | number;
export function definition(item: InventoryItem) {
  return itemCatalog[item.definition as keyof typeof itemCatalog];
}

export function attachmentSlots(item: InventoryItem): readonly AttachmentSlot[] {
  const def = definition(item);
  return "slots" in def ? def.slots : [];
}

export function attachmentStatus(host: Gear, slot: AttachmentSlot) {
  if (!attachmentSlots(host).includes(slot)) return "incompatible";
  return host.attachments?.[slot] ? "occupied" : "available";
}

export const backpackSizes = {
  fieldPack: startingBackpack,
  cargoPack: { width: 10, height: 7 },
} as const;
export type PackItem = Gear & { definition: keyof typeof backpackSizes };

export function createBackpack(make = createEquipmentFactory(),
  worn: PackItem = { definition: "fieldPack", instanceId: "pack-field" }) {
  let pack = createInventory(itemCatalog, backpackSizes[worn.definition]);

  function restore(source: { pack: typeof pack; equipped: Map<number, Gear>; worn: PackItem }) {
    const replacement = createInventory(itemCatalog, backpackSizes[source.worn.definition]);
    for (const { item, x, y, width } of source.pack.slots) {
      if (replacement.add(item, { x, y, rotate: width !== definition(item).width }))
        throw new Error("Invalid secured backpack layout");
    }
    pack = replacement;
    worn = structuredClone(source.worn);
    equipped.clear();
    for (const [index, item] of source.equipped) equipped.set(index, structuredClone(item));
  }

  function changePack(next: PackItem) {
    const replacement = createInventory(itemCatalog, backpackSizes[next.definition]);
    for (const { x, y, width, item } of pack.slots) {
      if (replacement.add(item, { x, y, rotate: width !== definition(item).width }))
        return "Move items inside the smaller grid or into the stash first";
    }
    pack = replacement;
    worn = next;
    return "";
  }
  const equipped = new Map<number, Gear>();
  function compatible(item: InventoryItem) {
    const def = definition(item);
    return sockets.flatMap(([, category], i) =>
      def?.kind === "equipment" && def.category === category ? [i] : []);
  }
  function hostAt(loc: Location) {
    if (typeof loc === "number") return equipped.get(loc);
    const item = pack.slots.find(s => s.x === loc.x && s.y === loc.y)?.item;
    return item && "instanceId" in item ? item : undefined;
  }

  function install(loc: Location, slot: AttachmentSlot, instanceId: string) {
    const host = hostAt(loc);
    const source = pack.slots.find(s => "instanceId" in s.item && s.item.instanceId === instanceId);
    if (!host || !source || !("instanceId" in source.item)) return "Item unavailable";
    const def = definition(source.item);
    const status = attachmentStatus(host, slot);
    if (status === "incompatible" || !("slot" in def) || def.slot !== slot)
      return "Incompatible attachment";
    if (status === "occupied") return "Remove the installed attachment first";
    pack.remove(source.x, source.y);
    host.attachments = { ...host.attachments, [slot]: source.item };
    if (typeof loc !== "number") pack.setAttachments(host.instanceId, host.attachments);
    return "";
  }

  function detach(loc: Location, slot: AttachmentSlot) {
    const host = hostAt(loc);
    const item = host?.attachments?.[slot];
    if (!host?.attachments || !item) return "Empty attachment slot";
    if (pack.add(item)) return "Backpack full · clear space first";
    delete host.attachments[slot];
    if (typeof loc !== "number") pack.setAttachments(host.instanceId, host.attachments);
    if (!Object.keys(host.attachments).length) delete host.attachments;
    return "";
  }

  function unequip(index: number, destination?: Destination) {
    const gear = equipped.get(index);
    if (!gear) return "Empty slot";
    if (pack.add(gear, destination)) return destination ? "Placement blocked" : "Backpack full · clear space first";
    equipped.delete(index);
    return "";
  }

  function transfer(from: Location, target?: number) {
    if (typeof from === "number") return unequip(from);
    return equipFrom(pack, from, target);
  }

  function equipFrom(source: typeof pack, from: Cell, target?: number) {
    const slot = source.slots.find(s => s.x === from.x && s.y === from.y);
    if (!slot || !("instanceId" in slot.item)) return "Cannot equip this item";
    const choices = compatible(slot.item);
    const index = target ?? choices.find(i => !equipped.has(i)) ?? choices[0];
    if (!choices.includes(index)) return "No compatible slot";
    const old = equipped.get(index);
    // Every item in a socket category shares its footprint, including rotated fits.
    source.remove(from.x, from.y);
    if (old) source.add(old, { ...from, rotate: slot.width !== definition(old).width });
    equipped.set(index, slot.item);
    return "";
  }
  function equipDrop(item: Gear) {
    const choices = compatible(item);
    const index = choices.find(i => !equipped.has(i)) ?? choices[0];
    if (index === undefined) return false;
    const old = equipped.get(index);
    if (old && pack.add(old)) return false;
    equipped.set(index, item);
    return true;
  }
  return { get pack() { return pack; }, get worn() { return worn; }, restore, changePack, equipFrom,
    equipped, compatible, transfer, unequip, equipDrop, make, hostAt, install, detach };
}

// Keep the starter loadout independent of the floor loot stream.
export function starterBackpack() {
  const bag = createBackpack();
  const { make } = bag;
  bag.equipped.set(2, make("pistol"));
  bag.equipped.set(3, make("blade"));
  return bag;
}

// Fill the 8×6 pack once, before preparation. Fixed rolls leave floor loot untouched.
export function cheatBackpack() {
  const bag = starterBackpack();
  const { make } = bag;
  const epic = () => .997;
  const items: InventoryItem[] = [
    make("rifle"), make("rifle", epic), make("vest"), make("vest", epic),
    make("helmet"), make("boots"), make("pistol"), make("blade"),
    make("relay"), make("relay"), make("energyCore"), make("optic"), make("optic"), make("phaseChip"),
    { definition: "fieldKit", quantity: itemCatalog.fieldKit.stackLimit },
    { definition: "scrap", quantity: itemCatalog.scrap.stackLimit },
  ];
  for (const item of items) {
    if (bag.pack.add(item)) throw new Error("Cheat equipment exceeds backpack capacity");
  }
  return bag;
}
