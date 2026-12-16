import { rifleKit } from "./test-kit";
import { expect, test } from "vitest";
import { createBackpack } from "./backpack";
import { createEncounter } from "./encounter";
import { createMarket } from "./market";
import { testRoom } from "./room";
import { preparationRows } from "../preparation-panel";

const origin = { x: 0, y: 0 };

test("equipped gear round trips through stash and pack with its roll, upgrades and mods", () => {
  const bag = createBackpack();
  const session = createMarket(bag);
  const { preparation: prep } = session;
  const rifle = bag.make("rifle", () => .9999);
  const optic = bag.make("optic", () => .985);
  bag.pack.add(rifle);
  bag.pack.add(optic);
  expect(bag.install(origin, "optic", optic.instanceId)).toBe("");
  session.funds.scrap = 2;
  expect(session.trade("upgrade", rifle.instanceId)).toBe("");
  const original = bag.hostAt(origin)!;
  expect(original).toMatchObject({ instanceId: rifle.instanceId, upgradeLevel: 1, attachments: { optic } });
  expect(bag.transfer(origin, 1)).toBe("");
  for (let i = 0; i < 3; i++) {
    expect(prep.storeEquipped(1)).toBe("");
    expect(prep.storeEquipped(1)).toBe("Empty slot");
    expect(prep.stash.slots.filter(s => s.item.definition === "rifle").map(s => s.item)).toEqual([original]);
    expect(session.deploy().equipped.size).toBe(0);
    expect(session.deploy().pack.slots).toHaveLength(0);
    expect(prep.transfer("stash", origin)).toBe("");
    expect(prep.transfer("stash", origin)).toBe("Item unavailable");
    expect(bag.transfer(origin, 1)).toBe("");
    expect(bag.equipped.get(1)).toEqual(original);
  }
});

test("full containers reject gear and partial stack transfers conserve quantity", () => {
  const bag = createBackpack();
  const { preparation: prep } = createMarket(bag);
  const helmet = bag.make("helmet");
  bag.equipped.set(4, helmet);
  prep.stash.add({ definition: "fieldKit", quantity: (12 * 14 - 6) * 5 - 1 });
  expect(prep.storeEquipped(4)).toBe("Stash full");
  expect(bag.equipped.get(4)).toEqual(helmet);
  bag.pack.add({ definition: "fieldKit", quantity: 5 });
  expect(prep.transfer("pack", origin)).toBe("Stash full · moved 1");
  expect(bag.pack.slots[0].item).toHaveProperty("quantity", 4);
  expect(prep.transfer("pack", origin)).toBe("Stash full");
  expect(prep.transfer("stash", origin)).toBe("");
  expect(bag.pack.slots.map(s => s.item)).toEqual([
    { definition: "fieldKit", quantity: 5 }, { definition: "fieldKit", quantity: 4 },
  ]);
  bag.pack.add({ definition: "scrap", quantity: 9999 });
  expect(prep.transfer("stash", prep.stash.slots[1])).toBe("Backpack full · moved 1");
  expect(prep.stash.slots[1].item).toHaveProperty("quantity", 4);
  expect(bag.pack.slots[1].item).toHaveProperty("quantity", 5);
  const before = prep.stash.slots;
  expect(prep.transfer("stash", before[1])).toBe("Backpack full");
  expect(prep.stash.slots).toEqual(before);
});

test("deployment starts with the chosen weapon, full effective caps and isolated session gear", ({ onTestFinished }) => {
  const session = createMarket(rifleKit());
  const { bag, preparation: prep } = session;
  const slot = (name: string) => bag.pack.slots.find(s => s.item.definition === name)!;
  expect(prep.transfer("pack", slot("vest"))).toBe("");
  expect(bag.transfer(slot("pistol"), 2)).toBe("");
  expect(bag.transfer(slot("energyCore"), 7)).toBe("");
  expect(prep.select(7)).toBe("Select an equipped weapon");
  expect(prep.select(2)).toBe("");
  expect(preparationRows(session)).toContain("Stash · 12/168");
  const game = createEncounter(testRoom, () => {}, [], undefined, undefined, undefined, undefined, session);
  onTestFinished(game.dispose);
  expect(game.loadout.selected).toBe(2);
  expect(game.ammo.magazine).toBe(12);
  expect(game.energy.current).toBe(110);
  expect(game.loadout.bag.pack.slots.some(s => s.item.definition === "vest")).toBe(false);
  game.loadout.bag.equipped.delete(2);
  game.reset();
  expect(game.loadout.bag.equipped.get(2)).toEqual(bag.equipped.get(2));
  expect(prep.stash.slots).toHaveLength(2);
  expect(prep.storeEquipped(2)).toBe("");
  game.reset();
  expect(game.loadout.selected).toBe(0);
  const other = createMarket(rifleKit());
  expect(other.preparation.stash.slots.map(s => s.item.definition)).toEqual(["cargoPack"]);
  expect(other.bag.pack.slots.some(s => s.item.definition === "vest")).toBe(true);
  expect(other.bag.equipped.has(7)).toBe(false);
});
