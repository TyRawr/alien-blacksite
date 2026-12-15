import { expect, test } from "vitest";
import { createFloorRandom, generationVersions } from "./generation";
import { createInventory } from "./inventory";
import { createEquipmentFactory, itemCatalog } from "./items";
import { rollEquipment } from "./rarity";

test.each([
  [0, "common", 0], [0.599999, "common", 0],
  [0.60, "uncommon", 1], [0.849999, "uncommon", 1],
  [0.85, "rare", 2], [0.949999, "rare", 2],
  [0.95, "epic", 3], [0.989999, "epic", 3],
  [0.99, "legendary", 3], [0.999999, "legendary", 3],
] as const)("tier boundary %s gives %s", (chance, rarity, count) => {
  let first = true;
  const gear = createEquipmentFactory()("rifle", () => {
    if (!first) return 0;
    first = false;
    return chance;
  });
  expect(gear.rarity).toBe(rarity);
  expect(gear.attributes).toEqual(Object.fromEntries(
    ["damage", "reloadSpeed", "accuracy"].slice(0, count).map(key => [key, 1])));
  expect(gear.effect).toBe(rarity === "legendary" ? "refundOnCriticalHit" : undefined);
});

test("seeded gear sequences repeat and vary by seed", () => {
  function sequence(expeditionSeed: number) {
    const { random } = createFloorRandom({ ...generationVersions, expeditionSeed, floorIndex: 0 });
    const create = createEquipmentFactory();
    return Array.from({ length: 30 }, () => create("blade", random));
  }
  expect(sequence(1)).toEqual(sequence(1));
  expect(sequence(1)).not.toEqual(sequence(2));
});

test("legendary armor retains compatible bonuses and effect across packs", () => {
  const gear = createEquipmentFactory()("vest", () => 0.999);
  expect(gear.attributes).toEqual({ energyRegen: 5, maxEnergy: 5, maxHealth: 5 });
  expect(gear.effect).toBe("shieldOnLowHealth");
  const a = createInventory(itemCatalog);
  const b = createInventory(itemCatalog);
  expect(a.add(gear)).toBe(0);
  expect(b.add(a.remove(0, 0))).toBe(0);
  expect(b.remove(0, 0)).toEqual(gear);
});

test("rejects invalid draws including those after the tier draw", () => {
  for (const value of [-1, NaN, 1]) {
    expect(() => rollEquipment("boots", () => value)).toThrow(RangeError);
    const draws = [0.9, 0, value];
    expect(() => rollEquipment("boots", () => draws.shift()!)).toThrow(RangeError);
  }
});
