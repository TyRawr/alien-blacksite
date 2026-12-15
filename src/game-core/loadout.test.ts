import { expect, test } from "vitest";
import { createEncounter } from "./encounter";
import { switchTicks, type Selection } from "./loadout";
import { testRoom } from "./room";
import { tickSeconds as dt } from "./time";

const idle = { right: 0, up: 0 };
const no = () => false;
function setup() {
  const game = createEncounter({ ...testRoom, enemySpawns: [], obstacles: [] }, () => {});
  const bag = game.loadout.bag;
  function equip(name: string, slot: number) {
    const item = bag.pack.slots.find(s => s.item.definition === name)!;
    game.setPaused(true);
    expect(bag.transfer(item, slot)).toBe("");
    game.setPaused(false);
  }
  function tick(selection?: Selection, fire = false, reload = false, quick = false) {
    game.advance(dt, idle, () => fire, () => reload, no, () => quick, () => selection);
  }
  function select(selection: Selection) {
    tick(selection);
    game.advance(switchTicks * dt, idle, no);
  }
  return { game, bag, tick, select, equip };
}

test("only equipped slots cycle and a switch cancels reload without spending reserves", ({ onTestFinished }) => {
  const { game, tick, select, equip } = setup();
  onTestFinished(game.dispose);
  tick(1, true);
  tick(undefined, false, true);
  expect(game.ammo.reloadRemaining).toBeGreaterThan(0);
  equip("rifle", 1);
  expect(game.ammo.reloadRemaining).toBeGreaterThan(0);
  tick("next", true);
  expect(game.loadout.selected).toBe(1);
  expect(game.ammo).toEqual({ magazine: 30, reserve: 120, reloadRemaining: 0 });
  game.advance((switchTicks - 1) * dt, idle, () => true);
  expect(game.stats.shotsFired).toBe(1);
  tick(undefined, true);
  expect(game.stats.shotsFired).toBe(2);
  tick(undefined, false, true);
  game.advance(2, idle, no);
  select("previous");
  expect(game.ammo).toEqual({ magazine: 29, reserve: 119, reloadRemaining: 0 });
  select("back");
  expect(game.loadout.selected).toBe(3);
  select("back");
  expect(game.loadout.selected).toBe(1);
  expect(game.ammo.magazine).toBe(30);
});

test("sidearm reloads take time and never use the shared primary reserve", ({ onTestFinished }) => {
  const { game, equip, tick, select } = setup();
  onTestFinished(game.dispose);
  equip("pistol", 2);
  game.ammo.reserve = 7;
  select(2);
  game.advance(3, idle, () => true);
  expect(game.ammo.magazine).toBe(0);
  expect(game.ammo.reloadRemaining).toBeGreaterThan(0);
  game.advance(1.3, idle, no);
  expect(game.ammo).toEqual({ magazine: 12, reserve: Infinity, reloadRemaining: 0 });
  tick(undefined, true);
  select(0);
  expect(game.ammo.reserve).toBe(7);
  select(2);
  expect(game.ammo.magazine).toBe(11);
});

test("quick melee preserves selection, blocks switches mid-swing and requires a blade", ({ onTestFinished }) => {
  const { game, bag, tick, select } = setup();
  onTestFinished(game.dispose);
  tick(undefined, true, false, true);
  tick(3);
  expect(game.windingUp).toBe(true);
  game.advance(0.65, idle, no);
  expect(game.loadout.selected).toBe(0);
  select(3);
  tick(undefined, true);
  expect(game.windingUp).toBe(true);
  game.setPaused(true);
  expect(bag.transfer(3)).toBe("");
  game.setPaused(false);
  expect(game.windingUp).toBe(false);
  expect(game.loadout.selected).toBe(0);
  game.advance(0.3, idle, no);
  tick(undefined, false, false, true);
  expect(game.windingUp).toBe(false);
  expect(game.stats.shotsFired).toBe(0);
});

test("replacing active gear preserves magazines by instance and allows an empty loadout", ({ onTestFinished }) => {
  const { game, bag, tick, equip } = setup();
  onTestFinished(game.dispose);
  tick(undefined, true);
  equip("rifle", 0);
  expect(game.ammo.magazine).toBe(30);
  equip("rifle", 0);
  expect(game.ammo.magazine).toBe(29);
  game.setPaused(true);
  expect(bag.transfer(0)).toBe("");
  expect(bag.transfer(3)).toBe("");
  game.setPaused(false);
  game.advance(1, idle, () => true);
  expect(game.loadout.selected).toBe(-1);
  expect(game.stats.shotsFired).toBe(1);
  equip("rifle", 1);
  expect(game.loadout.selected).toBe(1);
  game.reset();
  expect(game.loadout.selected).toBe(0);
  expect(game.ammo.magazine).toBe(30);
});

test("floor carry preserves selection, both magazines and pickups collected with sidearm active", ({ onTestFinished }) => {
  const room = { ...testRoom, enemySpawns: [], obstacles: [], encounter: undefined, extraction: undefined,
    transition: { ...testRoom.playerSpawn, radius: 2 } };
  const game = createEncounter(room, no);
  onTestFinished(game.dispose);
  const { bag } = game.loadout;
  const pistol = bag.pack.slots.find(s => s.item.definition === "pistol")!;
  expect(bag.transfer(pistol)).toBe("");
  const optic = bag.pack.slots.find(s => s.item.definition === "optic")!.item;
  if (!("instanceId" in optic)) throw new Error("Expected unique optic");
  expect(bag.install(2, "optic", optic.instanceId)).toBe("");
  game.advance(dt, idle, () => true);
  game.advance(dt, idle, no, no, no, no, () => 2);
  game.advance(switchTicks * dt, idle, no);
  game.pickups.add({ definition: { type: "ammo", amount: 30 }, position: { ...room.playerSpawn } });
  game.advance(dt, idle, () => true);
  game.advance(dt, idle, no, () => true);
  expect(game.ammo.reloadRemaining).toBeGreaterThan(0);
  const carry = game.transitionState()!;
  expect(carry.reserve).toBe(150);
  const next = createEncounter(room, no, [], undefined, undefined, carry);
  onTestFinished(next.dispose);
  expect(next.loadout.selected).toBe(2);
  expect(next.loadout.bag.equipped.get(2)?.attachments?.optic).toEqual(optic);
  expect(next.loadout.bag.pack.slots.map(s => s.item)).not.toContainEqual(optic);
  expect(next.ammo).toEqual({ magazine: 11, reserve: Infinity, reloadRemaining: 0 });
  next.advance(dt, idle, no, no, no, no, () => "previous");
  expect(next.loadout.selected).toBe(0);
  expect(next.ammo).toEqual({ magazine: 29, reserve: 150, reloadRemaining: 0 });
});

test("manual unequip and re-equip preserve the active item's magazine", ({ onTestFinished }) => {
  const { game, bag, tick, select } = setup();
  onTestFinished(game.dispose);
  tick(undefined, true);
  const original = bag.equipped.get(0);
  game.setPaused(true);
  expect(bag.unequip(0, { x: 4, y: 4 })).toBe("");
  game.setPaused(false);
  expect(game.loadout.selected).toBe(3);
  game.advance(0.3, idle, no);
  game.setPaused(true);
  expect(bag.transfer({ x: 4, y: 4 }, 1)).toBe("");
  game.setPaused(false);
  select(1);
  expect(bag.equipped.get(1)).toEqual(original);
  expect(game.ammo.magazine).toBe(29);
});

test("recovering dropped equipment retains attachments, magazine and identity without counting a new find", ({ onTestFinished }) => {
  const { game, bag, tick, select } = setup();
  onTestFinished(game.dispose);
  const optic = bag.pack.slots.find(s => s.item.definition === "optic")!.item;
  if (!("instanceId" in optic)) throw new Error("Missing optic");
  expect(bag.install(0, "optic", optic.instanceId)).toBe("");
  const original = structuredClone(bag.equipped.get(0));
  tick(undefined, true);
  game.setPaused(true);
  expect(game.dropItem(0)).toMatch(/Dropped/);
  expect(game.dropItem(0)).toMatch(/Empty/);
  game.setPaused(false);
  expect(game.loadout.selected).toBe(3);
  const ground = [...game.gear.active].find(g => g.playerDropped)!;
  expect(ground.item).toEqual(original);
  game.gear.press(game.gearTarget(ground.position));
  game.gear.release();
  tick();
  expect(game.stats.pickups).toBe(0);
  const packed = bag.pack.slots.find(s => s.item.definition === "rifle" &&
    "instanceId" in s.item && s.item.instanceId === original?.instanceId)!;
  expect(packed.item).toEqual(original);
  game.setPaused(true);
  expect(bag.transfer(packed, 0)).toBe("");
  game.setPaused(false);
  game.advance(.3, idle, no);
  select(0);
  expect(game.ammo.magazine).toBe(29);
});
