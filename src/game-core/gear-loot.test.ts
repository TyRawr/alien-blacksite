import { expect, test, onTestFinished } from "vitest";
import { createEncounter } from "./encounter";
import { createGearLoot, gearRules } from "./gear-loot";
import { createLoadout } from "./loadout";
import { createProjectiles } from "./projectiles";
import { testRoom } from "./room";
import { tickSeconds } from "./time";

const origin = { x: 0, z: 0 };
function setup() {
  const loadout = createLoadout(createProjectiles());
  const loot = createGearLoot(loadout, () => 0);
  const bag = loadout.bag;
  bag.pack.add({ definition: "fieldKit", quantity: 3 });
  bag.pack.add(bag.make("optic"));
  const entry = { position: { x: 1, z: 0 }, item: bag.make("helmet"), crate: false };
  loot.active.add(entry);
  const step = (count = 1) => {
    for (let i = 0; i < count; i++) loot.step(origin, [], false);
  };
  return { loot, bag, entry, step };
}

test("cursor chooses a reachable item and tapping collects that instance once", () => {
  const { loot, bag, entry, step } = setup();
  const near = { ...entry, position: origin, item: bag.make("optic") };
  loot.active.add(near);
  expect(loot.nearest(origin, [])).toBe(near);
  expect(loot.nearest(origin, [], entry.position)).toBe(entry);
  const wall = { x: 0.5, z: 0, width: 0.1, depth: 1, height: 1 };
  expect(loot.nearest(origin, [wall], entry.position)).toBe(near);
  loot.press(entry);
  loot.release();
  step();
  loot.press(entry);
  loot.release();
  step();
  expect(loot.collected).toBe(1);
  expect(loot.active.has(near)).toBe(true);
  expect(bag.pack.slots.map(s => s.item)).toContainEqual(entry.item);
});

test("full packs leave drops in place unless direct equip needs no storage", () => {
  const { loot, bag, entry, step } = setup();
  bag.pack.add({ definition: "scrap", quantity: 5000 });
  loot.press(entry);
  loot.release();
  step();
  expect(loot.message).toMatch(/full/);
  expect(loot.active.has(entry)).toBe(true);
  loot.press(entry);
  step(gearRules.holdTicks - 1);
  expect(bag.equipped.has(4)).toBe(false);
  step();
  expect(bag.equipped.get(4)).toEqual(entry.item);
  const other = { ...entry, item: bag.make("helmet") };
  loot.active.add(other);
  loot.press(other);
  step(gearRules.holdTicks);
  expect(loot.active.has(other)).toBe(true);
  expect(bag.equipped.get(4)).toEqual(entry.item);
  expect(loot.collected).toBe(1);
});

test("walking out of range, pausing or reaching an objective cancels the hold", () => {
  const { loot, entry, step } = setup();
  for (const cancel of [() => loot.step({ x: 5, z: 0 }, [], false), loot.cancel,
    () => loot.step(origin, [], true)]) {
    loot.press(entry);
    step(5);
    cancel();
    loot.release();
    step(gearRules.holdTicks);
    expect(loot.pending).toBeUndefined();
    expect(loot.active.has(entry)).toBe(true);
  }
});

test.each(["extraction", "transition"] as const)("available %s overrides loot at the pad", (type) => {
  const game = createEncounter({ ...testRoom, enemySpawns: [], obstacles: [],
    [type]: { ...testRoom.playerSpawn, radius: 2 } }, () => {});
  onTestFinished(game.dispose);
  game.advance(tickSeconds, { right: 0, up: 0 }, () => false);
  expect(game.gear.active.size).toBe(1);
  expect(game.gearTarget()).toBeUndefined();
  expect(type === "extraction" ? game.extract() : game.transitionState()).toBeTruthy();
});

test("field kits and attachments collect without equipping and retain quantity and ID", () => {
  const { loot, bag, step } = setup();
  for (const item of [{ definition: "fieldKit", quantity: 1 }, bag.make("optic")]) {
    const entry = { position: origin, item, crate: false };
    loot.active.add(entry);
    loot.press(entry);
    step();
    expect(loot.active.has(entry)).toBe(false);
    expect(bag.pack.slots.map(s => s.item)).toContainEqual("quantity" in item ? { ...item, quantity: 4 } : item);
  }
});

test("dropped stacks can be recovered in parts without duplicating the remainder", () => {
  const { loot, bag, step } = setup();
  const kits = bag.pack.slots.find(s => s.item.definition === "fieldKit")!;
  expect(loot.dropFromInventory(kits, origin, [])).toMatch(/Dropped field kit ×3/);
  const ground = [...loot.active].find(g => g.playerDropped)!;
  expect(ground.item).toEqual({ definition: "fieldKit", quantity: 3 });
  expect(loot.nearest(origin, [], ground.position)).toBe(ground);
  bag.pack.add({ definition: "fieldKit", quantity: 4 });
  bag.pack.add({ definition: "scrap", quantity: 5000 });
  for (let i = 0; i < 2; i++) {
    loot.press(ground);
    step();
    expect(ground.item).toEqual({ definition: "fieldKit", quantity: 2 });
    expect(loot.active.has(ground)).toBe(true);
  }
  const full = bag.pack.slots.find(s => s.item.definition === "fieldKit")!;
  expect(bag.pack.remove(full.x, full.y, 5)).toEqual({ definition: "fieldKit", quantity: 5 });
  loot.press(ground);
  step();
  expect(loot.active.has(ground)).toBe(false);
  expect(loot.collected).toBe(0);
  expect(bag.pack.slots.map(s => s.item)).toContainEqual({ definition: "fieldKit", quantity: 2 });
});

test("blocked ground never consumes an item and successful drops use separate clear spots", () => {
  const { loot, bag } = setup();
  const original = bag.pack.slots;
  const wall = { ...origin, width: 6, depth: 6, height: 1 };
  expect(loot.dropFromInventory(original[0], origin, [wall])).toMatch(/No clear ground/);
  expect(bag.pack.slots).toEqual(original);
  for (const source of original.slice(0, 2)) {
    expect(loot.dropFromInventory(source, origin, [])).toMatch(/Dropped/);
    expect(loot.dropFromInventory(source, origin, [])).toMatch(/unavailable/);
  }
  const drops = [...loot.active].filter(g => g.playerDropped);
  expect(drops).toHaveLength(2);
  expect(drops[0].position).not.toEqual(drops[1].position);
  expect(drops.map(g => g.item)).toEqual(original.slice(0, 2).map(s => s.item));
});
