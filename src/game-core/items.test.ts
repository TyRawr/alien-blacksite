import { expect, test } from "vitest";
import { createInventory } from "./inventory";
import { createEquipmentFactory, itemCatalog } from "./items";

test("copies of one definition have independent attributes and deterministic IDs", () => {
  const create = createEquipmentFactory();
  const first = create("rifle");
  const second = create("rifle");
  first.attributes.power = 3;
  expect(second.attributes).toEqual({});
  expect(first.instanceId).not.toBe(second.instanceId);
  expect(createEquipmentFactory()("rifle").instanceId).toBe(first.instanceId);
  expect(itemCatalog.rifle).not.toHaveProperty("attributes");
});

test("rotation and transfer preserve gear identity and isolate stored attributes", () => {
  const pack = createInventory(itemCatalog);
  const vest = createEquipmentFactory()("vest");
  vest.attributes.armor = 2;
  expect(pack.add(vest)).toBe(0);
  vest.attributes.armor = 8;
  expect(pack.move(0, 0, 1, 1, true)).toBe(true);
  expect(pack.slots[0]).toMatchObject({ width: 3, height: 2 });
  const other = createInventory(itemCatalog);
  expect(other.add(pack.remove(3, 2))).toBe(0);
  expect(other.remove(0, 0)).toEqual({ ...vest, attributes: { armor: 2 } });
});

test("materials and consumables stack separately at catalog limits", () => {
  const pack = createInventory(itemCatalog);
  for (const definition of ["scrap", "fieldKit"] as const) {
    const quantity = itemCatalog[definition].stackLimit;
    expect(pack.add({ definition, quantity: quantity + 1 })).toBe(0);
    expect(pack.remove(0, 0, quantity)).toEqual({ definition, quantity });
    expect(pack.remove(1, 0)).toEqual({ definition, quantity: 1 });
  }
});
