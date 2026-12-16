import { rifleKit } from "./test-kit";
import { expect, test } from "vitest";
import { createBackpack } from "./backpack";
import { createMarket, prices, quote } from "./market";
import { createEncounter } from "./encounter";
import { testRoom } from "./room";
import { marketRows } from "../market-panel";

test("purchases charge only for gear placed successfully and sales pay once", () => {
  const bag = createBackpack();
  const shop = createMarket(bag);
  expect(shop.buy("scrap")).toBe("Unknown listing");
  expect(shop.buy("constructor")).toBe("Unknown listing");
  expect(shop.buy("helmet")).toBe("Insufficient credits");
  shop.funds.credits = prices.helmet;
  expect(shop.buy("helmet")).toBe("");
  const helmet = bag.hostAt({ x: 0, y: 0 })!;
  expect(shop.funds.credits).toBe(0);
  expect(shop.trade("sell", helmet.instanceId)).toBe("");
  expect(shop.trade("sell", helmet.instanceId)).toBe("Item unavailable");
  expect(shop.funds.credits).toBe(quote(helmet).sale);
  expect(bag.pack.slots).toHaveLength(0);
  bag.pack.add({ definition: "scrap", quantity: 9999 });
  const before = bag.pack.slots;
  shop.funds.credits = prices.rifle;
  expect(shop.buy("rifle")).toBe("Backpack full");
  expect(shop.funds.credits).toBe(prices.rifle);
  expect(bag.pack.slots).toEqual(before);
});

test("invalid, equipped and modified items cannot be destroyed", () => {
  const bag = createBackpack();
  const shop = createMarket(bag);
  const rifle = bag.make("rifle");
  bag.equipped.set(0, rifle);
  expect(shop.trade("sell", rifle.instanceId)).toBe("Item unavailable");
  expect(shop.trade("upgrade", "missing")).toBe("Item unavailable");
  bag.unequip(0);
  const optic = bag.make("optic");
  bag.pack.add(optic);
  bag.install({ x: 0, y: 0 }, "optic", optic.instanceId);
  const before = bag.pack.slots;
  for (const action of ["sell", "dismantle"] as const)
    expect(shop.trade(action, rifle.instanceId)).toBe("Remove attachments first");
  expect(bag.pack.slots).toEqual(before);
  expect(shop.funds).toEqual({ credits: 0, scrap: 0, cores: 0 });
});

test("salvage and upgrades use shown prices, enforce caps and preserve identity and rolls", () => {
  const bag = createBackpack();
  const shop = createMarket(bag);
  const rifle = bag.make("rifle", () => .95);
  const spare = bag.make("pistol", () => .9999);
  bag.pack.add(rifle, { x: 0, y: 0, rotate: true });
  bag.pack.add(spare);
  const upgrade = () => shop.trade("upgrade", rifle.instanceId);
  expect(upgrade()).toBe("Insufficient scrap");
  expect(marketRows(shop)).toContain("Upgrade · 2 scrap");
  expect(marketRows(shop)).toContain("Dismantle · 10 scrap + 1 core");
  expect(shop.trade("dismantle", spare.instanceId)).toBe("");
  expect(shop.trade("dismantle", spare.instanceId)).toBe("Item unavailable");
  expect(shop.funds).toEqual({ credits: 0, scrap: 10, cores: 1 });
  expect(upgrade()).toBe("");
  expect(upgrade()).toBe("");
  expect(shop.funds.scrap).toBe(4);
  shop.funds.scrap = 12;
  shop.funds.cores = 0;
  expect(upgrade()).toBe("Insufficient upgrade cores");
  expect(shop.funds.scrap).toBe(12);
  shop.funds.cores = 4;
  expect(upgrade()).toBe("");
  expect(upgrade()).toBe("Maximum level reached");
  expect(shop.funds).toEqual({ credits: 0, scrap: 0, cores: 0 });
  expect(shop.deploy().pack.slots[0]).toMatchObject({ width: 2, height: 4,
    item: { ...rifle, upgradeLevel: 3, attributes: { ...rifle.attributes, damage: 3 } } });
});

test("restarting deploys the traded kit without spending pending rewards or duplicating stock", ({ onTestFinished }) => {
  const shop = createMarket(rifleKit());
  const game = createEncounter(testRoom, () => {}, [], undefined, undefined, undefined, undefined, shop);
  onTestFinished(game.dispose);
  game.resources.pending.credits = 100;
  expect(shop.buy("optic")).toBe("Insufficient credits");
  const spare = shop.bag.pack.slots.find(s => s.item.definition === "rifle")!.item;
  if (!("instanceId" in spare)) throw Error("missing spare");
  expect(shop.trade("sell", spare.instanceId)).toBe("");
  expect(shop.buy("helmet")).toBe("");
  const before = shop.bag.pack.slots;
  game.reset();
  expect(game.resources.secured.credits).toBe(quote(spare).sale - prices.helmet);
  expect(game.resources.pending.credits).toBe(0);
  expect(game.loadout.bag.pack.slots.filter(s => s.item.definition === "helmet")).toHaveLength(2);
  game.loadout.bag.pack.remove(0, 0);
  game.reset();
  expect(shop.bag.pack.slots).toEqual(before);
  expect(game.loadout.bag.pack.slots.filter(s => s.item.definition === "helmet")).toHaveLength(2);
});
