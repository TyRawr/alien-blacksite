import { expect, test } from "vitest";
import { createInventory } from "./inventory";

const catalog = {
  kit: { kind: "consumable", width: 1, height: 1, stackLimit: 5 },
  boost: { kind: "consumable", width: 1, height: 1, stackLimit: 3 },
  armor: { kind: "equipment", width: 2, height: 3 },
  accessory: { kind: "equipment", width: 1, height: 1 },
} as const;
const kits = (quantity: number) => ({ definition: "kit", quantity });
const armor = { definition: "armor", instanceId: "a" };

test("independent 8×6 packs own their contents", () => {
  const pack = createInventory(catalog);
  const other = createInventory(catalog);
  expect([pack.width, pack.height, pack.slots]).toEqual([8, 6, []]);
  const item = { ...armor };
  pack.add(item);
  item.instanceId = "changed";
  pack.slots[0].x = 9;
  expect(pack.slots[0]).toMatchObject({ x: 0, item: armor });
  expect(other.slots).toEqual([]);
  expect(other.add(armor)).toBe(0);
});

test("fill existing stacks before gaps, preserve overflow and separate definitions", () => {
  const pack = createInventory(catalog, { width: 3, height: 1 });
  const boost = { definition: "boost", quantity: 1 };
  pack.add(boost);
  expect(pack.add(kits(7))).toBe(0);
  expect(pack.remove(1, 0, 5)).toEqual(kits(5));
  expect(pack.add(kits(2))).toBe(0);
  expect(pack.slots.map(s => s.item)).toEqual([boost, kits(4)]);
  expect(pack.add(kits(9))).toBe(3);
  expect(pack.slots.map(s => s.item)).toEqual([boost, kits(5), kits(5)]);
  expect(pack.remove(2, 0, 2)).toEqual(kits(2));
  expect(pack.add(kits(3))).toBe(1);
});

test("automatic rotation and removal from an interior cell free the whole rectangle", () => {
  const pack = createInventory(catalog, { width: 3, height: 2 });
  expect(pack.add(armor)).toBe(0);
  expect(pack.slots).toEqual([{ x: 0, y: 0, width: 3, height: 2, item: armor }]);
  expect(pack.add(kits(1))).toBe(1);
  expect(pack.add({ ...armor, instanceId: "b" })).toBe(1);
  expect(pack.remove(2, 1)).toEqual(armor);
  expect(pack.add(kits(30))).toBe(0);
  expect(pack.slots).toHaveLength(6);
});

test("moving and rotating respect bounds and other items", () => {
  const pack = createInventory(catalog);
  pack.add(armor);
  pack.add(kits(1));
  const before = pack.slots;
  expect(pack.move(0, 0, 0, 0, true)).toBe(false);
  expect(pack.move(0, 0, 7, 0)).toBe(false);
  expect(pack.move(0, 0, -1, 2)).toBe(false);
  expect(pack.slots).toEqual(before);
  expect(pack.move(1, 1, 5, 4, true)).toBe(true);
  expect(pack.remove(7, 5)).toEqual(armor);
});

test("invalid requests preserve all items, including when duplicate IDs cross definitions", () => {
  const pack = createInventory(catalog);
  pack.add(armor);
  pack.add(kits(2));
  const before = pack.slots;
  for (const n of [0, -1, 1.2, NaN, Infinity, 2 ** 53]) {
    expect(() => pack.add(kits(n))).toThrow();
    expect(() => pack.remove(2, 0, n)).toThrow();
  }
  expect(() => pack.add({ ...armor, definition: "accessory" })).toThrow(/Duplicate/);
  expect(() => pack.add({ ...armor, instanceId: "" })).toThrow();
  expect(() => pack.add({ definition: "unknown", quantity: 1 })).toThrow();
  expect(() => pack.add({ definition: "armor", quantity: 1 })).toThrow();
  expect(() => pack.remove(0, 0, 2)).toThrow();
  expect(() => pack.remove(2, 0, 3)).toThrow();
  expect(() => pack.remove(7, 5)).toThrow();
  expect(pack.slots).toEqual(before);
});

test("invalid dimensions and stack limits fail at creation", () => {
  expect(() => createInventory(catalog, { width: 0, height: 6 })).toThrow();
  expect(() => createInventory({ kit: { ...catalog.kit, stackLimit: 0 } })).toThrow();
  expect(() => createInventory({ armor: { ...catalog.armor, height: 1.5 } })).toThrow();
});

test("failed compaction preserves a tight manually rotated layout", () => {
  const pack = createInventory({
    wide: { kind: "equipment", width: 3, height: 2 },
    square: { kind: "equipment", width: 2, height: 2 },
  }, { width: 4, height: 3 });
  pack.add({ definition: "wide", instanceId: "1" });
  expect(pack.move(0, 0, 0, 0, true)).toBe(true);
  expect(pack.add({ definition: "square", instanceId: "2" })).toBe(0);
  const before = pack.slots;
  expect(pack.sort()).toBe(false);
  expect(pack.slots).toEqual(before);
});
