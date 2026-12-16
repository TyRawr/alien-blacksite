import { rifleKit } from "./test-kit";
import { expect, test } from "vitest";
import { createBackpack } from "./backpack";
import { createEquipmentFactory } from "./items";

test("valid previews, rotation, sorting and transfers conserve every item and roll", () => {
  const bag = rifleKit();
  const { pack, equipped, transfer } = bag;
  const contents = () => [...pack.slots.map(s => s.item), ...equipped.values()]
    .map(item => JSON.stringify(item)).sort();
  const original = contents();
  const before = pack.slots;
  expect(pack.canMove(0, 0, 4, 0)).toBe(false);
  expect(pack.canMove(0, 0, 6, 2, true)).toBe(false);
  expect(pack.canMove(0, 0, 4, 3, true)).toBe(false);
  expect(pack.canMove(0, 0, 4, 4)).toBe(true);
  expect(pack.slots).toEqual(before);
  expect(pack.move(0, 0, 4, 4)).toBe(true);
  expect(pack.move(4, 4, 0, 0)).toBe(true);
  expect(pack.move(2, 2, 5, 3, true)).toBe(false); // Starter chip
  expect(pack.move(2, 2, 6, 3, true)).toBe(true);
  expect(transfer({ x: 0, y: 0 }, 4)).toBeTruthy();
  expect(transfer({ x: 0, y: 0 })).toBe("");
  expect(equipped.get(1)?.rarity).toBe("common");
  expect(transfer(1)).toBe("");
  expect(transfer({ x: 0, y: 0 }, 0)).toBe("");
  expect(pack.sort()).toBe(true);
  expect(contents()).toEqual(original);
  const layout = pack.slots;
  expect(pack.sort()).toBe(true);
  expect(pack.slots).toEqual(layout);
});

test("a full pack rejects unequip and permits a compatible exchange", () => {
  const { pack, equipped, transfer } = createBackpack();
  const create = createEquipmentFactory();
  const first = create("helmet");
  const second = create("helmet");
  pack.add(first);
  expect(transfer({ x: 0, y: 0 })).toBe("");
  pack.add(second);
  pack.add({ definition: "scrap", quantity: 44 * 99 });
  const before = pack.slots;
  expect(transfer(4)).toMatch(/full/);
  expect(pack.slots).toEqual(before);
  expect(equipped.get(4)).toEqual(first);
  expect(transfer({ x: 0, y: 0 })).toBe("");
  expect(equipped.get(4)).toEqual(second);
  expect(pack.slots.find(s => s.x === 0 && s.y === 0)?.item).toEqual(first);
});

test("all ten slots accept their category and reject incompatible gear", () => {
  const bag = createBackpack();
  const create = createEquipmentFactory();
  const items = ["rifle", "rifle", "pistol", "blade", "helmet", "vest", "boots",
    "energyCore", "relay", "relay"] as const;
  items.forEach((name, index) => {
    const gear = create(name);
    expect(bag.pack.add(gear)).toBe(0);
    expect(bag.transfer({ x: 0, y: 0 }, (index + 4) % 10)).toMatch(/compatible/);
    expect(bag.transfer({ x: 0, y: 0 }, index)).toBe("");
    expect(bag.equipped.get(index)).toEqual(gear);
  });
  expect(bag.equipped.size).toBe(10);
  expect(bag.compatible(create("optic"))).toEqual([]);
});

test("incompatible attachments, occupied slots and stale selections preserve both items", () => {
  const bag = createBackpack();
  const { make, equipped, pack } = bag;
  equipped.set(2, make("pistol"));
  equipped.set(3, make("blade"));
  const optic = make("optic", () => .985);
  const spare = make("optic");
  const chip = make("phaseChip");
  const helmet = make("helmet");
  for (const item of [optic, spare, chip, helmet]) pack.add(item);
  const before = pack.slots;
  const hosts = structuredClone(equipped);
  expect(bag.install(2, "chip", chip.instanceId)).toMatch(/Incompatible/);
  expect(bag.install(2, "optic", chip.instanceId)).toMatch(/Incompatible/);
  expect(bag.install(3, "optic", optic.instanceId)).toMatch(/Incompatible/);
  expect(bag.install(2, "optic", helmet.instanceId)).toMatch(/Incompatible/);
  expect(bag.install(1, "optic", optic.instanceId)).toMatch(/unavailable/);
  expect(pack.slots).toEqual(before);
  expect(equipped).toEqual(hosts);
  expect(bag.install(2, "optic", optic.instanceId)).toBe("");
  const after = pack.slots;
  expect(bag.install(2, "optic", spare.instanceId)).toMatch(/Remove/);
  expect(bag.install(2, "optic", optic.instanceId)).toMatch(/unavailable/);
  expect(pack.slots).toEqual(after);
  expect(equipped.get(2)?.attachments).toEqual({ optic });
});

test("full pack blocks removal and host transfer until space opens", () => {
  const bag = createBackpack();
  const host = bag.make("rifle");
  const optic = bag.make("optic", () => .9999);
  bag.equipped.set(0, host);
  bag.pack.add(optic);
  expect(bag.install(0, "optic", optic.instanceId)).toBe("");
  bag.pack.add({ definition: "scrap", quantity: 48 * 99 });
  const full = bag.pack.slots;
  expect(bag.detach(0, "optic")).toMatch(/full/);
  expect(bag.transfer(0)).toMatch(/full/);
  expect(bag.equipped.get(0)?.attachments?.optic).toEqual(optic);
  expect(bag.pack.slots).toEqual(full);
  bag.pack.remove(0, 0, 99);
  expect(bag.detach(0, "optic")).toBe("");
  expect(bag.detach(0, "optic")).toMatch(/Empty/);
  expect(bag.pack.remove(0, 0)).toEqual(optic);
  expect(bag.equipped.get(0)?.attachments).toBeUndefined();
});

test("attachments follow the host instance through a swap, sort and re-equip", () => {
  const bag = createBackpack();
  const first = bag.make("rifle");
  const second = bag.make("rifle");
  const optic = bag.make("optic", () => .985);
  const chip = bag.make("phaseChip", () => .997);
  bag.equipped.set(0, first);
  bag.pack.add(second);
  bag.pack.add(optic);
  bag.pack.add(chip);
  expect(bag.install(0, "optic", optic.instanceId)).toBe("");
  expect(bag.install(0, "chip", chip.instanceId)).toBe("");
  expect(bag.transfer({ x: 0, y: 0 }, 0)).toBe("");
  expect(bag.equipped.get(0)?.attachments).toBeUndefined();
  expect(bag.pack.sort()).toBe(true);
  expect(bag.pack.slots).toHaveLength(1);
  expect(bag.transfer({ x: 0, y: 0 }, 1)).toBe("");
  expect(bag.equipped.get(1)).toMatchObject({ instanceId: first.instanceId, attachments: { optic, chip } });
});

test("a packed host retains its rotated footprint and ID during install and removal", () => {
  const bag = createBackpack();
  const host = bag.make("rifle");
  const optic = bag.make("optic", () => .9999);
  const chip = bag.make("phaseChip", () => .985);
  bag.pack.add(optic);
  bag.pack.add(host);
  bag.pack.add(chip);
  const loc = { x: 6, y: 2 };
  expect(bag.pack.move(1, 0, loc.x, loc.y, true)).toBe(true);
  const before = bag.pack.slots[1];
  expect(bag.install(loc, "optic", optic.instanceId)).toBe("");
  expect(bag.install(loc, "chip", chip.instanceId)).toBe("");
  expect(bag.pack.slots).toEqual([{ ...before, item: { ...host, attachments: { optic, chip } } }]);
  expect(bag.equipped.size).toBe(0);
  expect(bag.detach(loc, "chip")).toBe("");
  expect(bag.detach(loc, "optic")).toBe("");
  expect(bag.pack.slots[0]).toEqual(before);
  expect(bag.pack.slots.slice(1).map(s => s.item)).toEqual([chip, optic]);
});

test("incompatible, occupied and stale packed drops preserve every cell and roll", () => {
  const bag = createBackpack();
  const pistol = bag.make("pistol");
  const optic = bag.make("optic");
  const spare = bag.make("optic", () => .9999);
  const chip = bag.make("phaseChip");
  for (const item of [pistol, optic, spare, chip]) bag.pack.add(item);
  const loc = { x: 0, y: 0 };
  expect(bag.install(loc, "optic", optic.instanceId)).toBe("");
  const before = bag.pack.slots;
  expect(bag.install(loc, "optic", spare.instanceId)).toMatch(/Remove/);
  expect(bag.install(loc, "chip", chip.instanceId)).toMatch(/Incompatible/);
  expect(bag.install({ x: 7, y: 5 }, "chip", chip.instanceId)).toMatch(/unavailable/);
  expect(bag.install(loc, "optic", optic.instanceId)).toMatch(/unavailable/);
  expect(bag.pack.slots).toEqual(before);
  bag.pack.add({ definition: "scrap", quantity: 48 * 99 });
  const full = bag.pack.slots;
  expect(bag.detach(loc, "optic")).toMatch(/full/);
  expect(bag.pack.slots).toEqual(full);
});

test("explicit Primary II drop preserves the epic rifle and leaves Primary I alone", () => {
  const bag = rifleKit();
  const first = bag.equipped.get(0);
  bag.pack.remove(0, 0);
  bag.pack.add(bag.make("rifle", () => .997));
  const epic = bag.pack.slots.find(s => s.item.definition === "rifle")!;
  expect(epic.item).toMatchObject({ rarity: "epic" });
  const before = bag.pack.slots;
  expect(bag.transfer(epic, 2)).toMatch(/compatible/);
  expect(bag.pack.slots).toEqual(before);
  expect(bag.transfer(epic, 1)).toBe("");
  expect(bag.equipped.get(0)).toEqual(first);
  expect(bag.equipped.get(1)).toEqual(epic.item);
  expect(bag.pack.slots.map(s => s.item)).not.toContainEqual(epic.item);
});

test("dragging from equipment places the intact item only at the previewed footprint", () => {
  const bag = createBackpack();
  const host = bag.make("rifle", () => .997);
  const optic = bag.make("optic", () => .985);
  bag.equipped.set(1, host);
  bag.pack.add(optic);
  expect(bag.install(1, "optic", optic.instanceId)).toBe("");
  bag.pack.add({ definition: "scrap", quantity: 1 });
  const before = bag.pack.slots;
  const equipped = structuredClone(bag.equipped);
  for (const target of [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 6, y: 2 }]) {
    expect(bag.pack.equipmentSpot(host, target)).toBeUndefined();
    expect(bag.unequip(1, target)).toMatch(/blocked/);
    expect(bag.pack.slots).toEqual(before);
    expect(bag.equipped).toEqual(equipped);
  }
  const target = { x: 6, y: 2, rotate: true };
  const preview = bag.pack.equipmentSpot(host, target);
  expect(preview).toEqual({ x: 6, y: 2, width: 2, height: 4 });
  expect(bag.unequip(1, target)).toBe("");
  expect(bag.equipped.has(1)).toBe(false);
  expect(bag.pack.slots).toEqual([...before, { ...preview, item: equipped.get(1) }]);
  expect(bag.unequip(1, target)).toBe("Empty slot");
  expect(bag.pack.slots).toHaveLength(2);
});
