import { expect, test } from "vitest";
import { createBackpack } from "./game-core/backpack";
import { createMarket } from "./game-core/market";
import { beginPreparationDrag, preparationRows } from "./preparation-panel";

function setup() {
  const bag = createBackpack();
  const market = createMarket(bag);
  const rifle = bag.make("rifle", () => .997);
  bag.pack.add(rifle);
  const rows = Array.from({ length: 10 }, (_, i) => ({
    dataset: { index: String(i) }, classList: { toggle() {} },
  }));
  const ghost = { hidden: true, style: {}, classList: { toggle() {} } };
  const grid = {
    querySelector: () => ghost,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
  };
  const stashGrid = { ...grid, getBoundingClientRect: () => ({ left: 1000, top: 0, width: 1200, height: 1400 }) };
  const root = {
    querySelector: (selector: string) => selector.includes("stash") ? stashGrid : selector.includes("pack-slot") ? rows[0] : grid,
    querySelectorAll: () => rows,
    ownerDocument: { elementFromPoint: (x: number, y: number) => ({
      closest: (selector: string) => selector === ".pack-grid" ? x >= 0 : selector === "[data-container=stash]" ? x >= 1000 :
        selector === "[data-pack-slot]" ? y < 0 : x < 0 ? rows[Math.floor(y / 50)] : undefined,
    }) },
  } as unknown as HTMLDialogElement;
  function drag(from: string | number, x: number, y: number, rotate = false, stash = false) {
    const source = {
      dataset: typeof from === "number" ? { index: String(from) } : { loc: from },
      closest: () => stash, focus() {}, setPointerCapture() {},
    };
    const start = {
      target: { closest: (selector: string) => selector === "[data-act]" ? null : source },
      clientX: typeof from === "number" ? -50 : Number(from.split(",")[0]) * 100 + 50 + (stash ? 1000 : 0),
      clientY: typeof from === "number" ? from * 50 + 25 : Number(from.split(",")[1]) * 100 + 50,
    } as unknown as PointerEvent;
    const gesture = beginPreparationDrag(root, market, start)!;
    const end = { clientX: x, clientY: y } as PointerEvent;
    gesture.move(end);
    if (rotate) gesture.rotate();
    return gesture.finish(end);
  }
  return { bag, market, rifle, drag };
}

test("preparation grid equips, swaps and returns a rotated item to the requested cells", () => {
  const { bag, market, rifle, drag } = setup();
  expect(preparationRows(market)).toContain('class="pack-grid"');
  expect(drag("0,0", -50, 25)?.message).toBe("");
  expect(bag.equipped.get(0)).toEqual(rifle);
  const other = bag.make("rifle");
  bag.pack.add(other);
  drag("0,0", -50, 25);
  expect(bag.equipped.get(0)).toEqual(other);
  expect(bag.hostAt({ x: 0, y: 0 })).toEqual(rifle);
  expect(drag(0, 700, 400, true)?.cell).toEqual({ container: "pack", x: 6, y: 2 });
  expect(bag.equipped.has(0)).toBe(false);
  expect(bag.pack.slots[1]).toMatchObject({ item: other, x: 6, y: 2, width: 2, height: 4 });
  expect(drag("6,2", -50, 75)?.message).toBe("");
  expect(bag.equipped.get(1)).toEqual(other);
});

test("invalid slots, collisions and outside drops leave both containers intact", () => {
  const { bag, drag } = setup();
  const helmet = bag.make("helmet");
  bag.equipped.set(4, helmet);
  const before = bag.pack.slots;
  expect(drag("0,0", -50, 225)?.message).toBe("Placement cancelled");
  expect(drag(4, 100, 100)?.message).toBe("Placement cancelled");
  expect(drag("0,0", 950, 350)?.message).toBe("Placement cancelled");
  expect(bag.pack.slots).toEqual(before);
  expect(bag.equipped.get(4)).toEqual(helmet);
});

test("deployment preserves manually rotated gear and stack locations", () => {
  const { bag, market, drag } = setup();
  bag.pack.add({ definition: "fieldKit", quantity: 3 });
  expect(drag("4,0", 750, 550)?.cell).toEqual({ container: "pack", x: 7, y: 5 });
  expect(drag("0,0", 350, 150, true)?.cell).toEqual({ container: "pack", x: 3, y: 1 });
  expect(bag.pack.slots[0]).toMatchObject({ width: 2, height: 4 });
  expect(market.deploy().pack.slots).toEqual(bag.pack.slots);
});

test("drag between both grids and Loadout retains rotation, gear identity and quantities", () => {
  const { bag, market, rifle, drag } = setup();
  const { stash } = market.preparation;
  expect(drag("0,0", 1250, 850, true)?.message).toBe("");
  expect(stash.slots[1]).toMatchObject({ x: 2, y: 8, width: 2, height: 4, item: rifle });
  expect(drag("2,8", 1550, 950, false, true)?.message).toBe("");
  expect(drag("5,9", 350, 50, false, true)?.message).toBe("");
  expect(bag.pack.slots[0]).toMatchObject({ x: 3, y: 0, width: 2, height: 4, item: rifle });
  drag("3,0", -50, 25);
  expect(drag(0, 1200, 100)?.message).toBe("");
  expect(stash.slots[1]).toMatchObject({ x: 0, y: 0, item: rifle });
  expect(drag("0,0", -50, 25, false, true)?.message).toBe("");
  expect(bag.equipped.get(0)).toEqual(rifle);
  bag.pack.add({ definition: "fieldKit", quantity: 3 });
  expect(drag("0,0", 2150, 1350)?.message).toBe("");
  expect(stash.slots[1]).toMatchObject({ x: 11, y: 13, item: { quantity: 3 } });
});

test("pack swaps follow the player into a raid and reject a smaller grid until edges are clear", () => {
  const { bag, market, rifle, drag } = setup();
  const { stash } = market.preparation;
  const field = bag.worn;
  const cargo = stash.slots[0].item;
  expect(drag("10,0", 200, -30, false, true)?.message).toBe("");
  expect(bag.worn).toEqual(cargo);
  expect(stash.slots[0].item).toEqual(field);
  expect(bag.pack.move(0, 0, 6, 5)).toBe(true);
  const raid = market.deploy();
  expect(raid.worn).toEqual(cargo);
  expect(raid.pack).toMatchObject({ width: 10, height: 7 });
  expect(raid.pack.slots[0]).toMatchObject({ x: 6, y: 5, item: rifle });
  expect(market.preparation.equipPack({ x: 10, y: 0 })).toContain("smaller grid");
  expect(bag.worn).toEqual(cargo);
  expect(bag.pack.slots).toEqual(raid.pack.slots);
  expect(stash.slots[0].item).toEqual(field);
  expect(bag.pack.move(6, 5, 0, 0)).toBe(true);
  expect(market.preparation.equipPack({ x: 10, y: 0 })).toBe("");
  expect(bag.worn).toEqual(field);
  expect(bag.pack).toMatchObject({ width: 8, height: 6 });
  expect(bag.pack.slots[0].item).toEqual(rifle);
});

test("the starting pistol uses the common color even when selected", () => {
  expect(preparationRows(createMarket())).toContain('data-index="2" data-equipped class="common selected"');
});

test("a stashed shotgun shows shell count and range and fits either primary", () => {
  const market = createMarket();
  const { bag, preparation } = market;
  preparation.deposit(bag.make("shotgun"));
  const slot = preparation.stash.slots.find(s => s.item.definition === "shotgun")!;
  const html = preparationRows(market, { container: "stash", x: slot.x, y: slot.y });
  expect(html).toContain("4 shells · 45° cone");
  expect(html).toContain("Damage 87.5");
  expect(html).toContain("Full damage to 3 units");
  expect(html).toContain("Equip · Primary I");
  expect(html).toContain("Equip · Primary II");
  expect(html).not.toContain("undefined");
  expect(bag.equipFrom(preparation.stash, slot, 1)).toBe("");
  expect(market.deploy().equipped.get(1)?.definition).toBe("shotgun");
});

test("launcher preview shows radius, falloff and primary slot actions", () => {
  const market = createMarket();
  const { bag, preparation } = market;
  preparation.deposit(bag.make("grenadeLauncher"));
  const slot = preparation.stash.slots.find(s => s.item.definition === "grenadeLauncher")!;
  const html = preparationRows(market, { container: "stash", x: slot.x, y: slot.y });
  expect(html).toContain("4 rounds · Radius 2.5 · 50% at edge");
  expect(html).toContain("Damage 80");
  expect(html).toContain("Equip · Primary II");
  expect(html).not.toContain("undefined");
  expect(bag.equipFrom(preparation.stash, slot, 0)).toBe("");
});

test("flamethrower preview explains the tank and lingering burn", () => {
  const market = createMarket();
  const { bag, preparation } = market;
  preparation.deposit(bag.make("flamethrower"));
  const slot = preparation.stash.slots.find(s => s.item.definition === "flamethrower")!;
  const html = preparationRows(market, { container: "stash", x: slot.x, y: slot.y });
  expect(html).toContain("50 fuel · 6.5 units · 30° cone");
  expect(html).toContain("Burn 2s · Up to 3 stacks");
  expect(bag.equipFrom(preparation.stash, slot, 0)).toBe("");
});
