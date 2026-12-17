import { rifleEncounter } from "./test-kit";
import { damagePlayer } from "./player";
import { expect, test } from "vitest";
import { createEncounter } from "./encounter";
import { switchTicks, type Selection } from "./loadout";
import { testRoom } from "./room";
import { tickSeconds as dt } from "./time";

const idle = { right: 0, up: 0 };
const no = () => false;
function setup() {
  const game = rifleEncounter({ ...testRoom, enemySpawns: [], obstacles: [] }, () => {});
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
  expect(game.ammo).toEqual({ magazine: 12, reserve: 96, reloadRemaining: 0 });
  tick(undefined, true);
  select(0);
  expect(game.ammo.reserve).toBe(7);
  select(2);
  expect(game.ammo.reserve).toBe(96);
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
  const game = rifleEncounter(room, no);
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
  game.ammo.reserve = 9;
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
  expect(next.ammo).toEqual({ magazine: 11, reserve: 9, reloadRemaining: 0 });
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

test("gear recalculates caps and regen without refills, stacking or changing sprint rules", ({ onTestFinished }) => {
  const { game, bag, tick } = setup();
  onTestFinished(game.dispose);
  const core = { ...bag.make("energyCore"), attributes: { maxEnergy: 3, energyRegen: 5, maxHealth: 2 } };
  for (let i = 0; i < 3; i++) {
    bag.equipped.set(7, core);
    game.loadout.reconcile();
    expect(game.energy).toMatchObject({ maximum: 113, current: 100, minimum: 10 });
    expect(game.player).toMatchObject({ maxHealth: 102, health: 100 });
    tick();
    expect(game.energy.current).toBeCloseTo(100 + 20 * dt);
    game.player.health = 102;
    bag.equipped.delete(7);
    game.loadout.reconcile();
    expect(game.energy).toMatchObject({ maximum: 100, current: 100, regenPerSecond: 15 });
    expect(game.player).toMatchObject({ maxHealth: 100, health: 100 });
  }
  bag.equipped.set(7, core);
  game.loadout.reconcile();
  game.setSprint(true);
  game.advance(dt, { right: 1, up: 0 }, no);
  expect(game.energy.current).toBeCloseTo(100 - 20 * dt);
  expect(game.player.speed).toBe(5);
});

test("installed rolls follow the selected weapon and preserve primary ammo", ({ onTestFinished }) => {
  const { game, bag, tick, select } = setup();
  onTestFinished(game.dispose);
  const rifle = bag.equipped.get(0)!;
  rifle.attributes = { damage: 3 };
  rifle.attachments = { chip: { ...bag.make("phaseChip"), attributes: { damage: 2 } } };
  bag.equipped.set(1, bag.make("rifle"));
  game.loadout.reconcile();
  expect(game.weapon.reloadSeconds).toBeCloseTo(1.8 / 1.05);
  tick(undefined, true);
  expect([...game.shots][0].damage).toBe(30);
  select(1);
  expect(game.weapon.damage).toBe(25);
  select(0);
  expect(game.ammo.magazine).toBe(29);
  tick(undefined, false, true);
  tick();
  const progress = game.ammo.reloadRemaining / game.weapon.reloadSeconds;
  expect(progress).toBeGreaterThan(0);
  delete rifle.attachments;
  game.loadout.reconcile();
  expect(game.ammo.reloadRemaining / game.weapon.reloadSeconds).toBeCloseTo(progress);
  expect(game.weapon).toMatchObject({ damage: 28, reloadSeconds: 1.8 });
  expect(game.ammo.magazine).toBe(29);
});

test("armor reduces incoming damage and accessory critical chance applies to shots", ({ onTestFinished }) => {
  const { game, bag, tick } = setup();
  onTestFinished(game.dispose);
  bag.equipped.set(5, { ...bag.make("vest"), attributes: { armor: 3 } });
  bag.equipped.set(8, { ...bag.make("relay"), attributes: { criticalChance: 100 } });
  game.loadout.reconcile();
  damagePlayer(game.player, 10);
  expect(game.player.health).toBe(95);
  tick(undefined, true);
  expect([...game.shots][0].damage).toBe(50);
  bag.equipped.delete(5);
  game.loadout.reconcile();
  damagePlayer(game.player, 10);
  expect(game.player.health).toBe(85);
});

test("a fresh deployment and restart have only the pistol and knife", ({ onTestFinished }) => {
  const game = createEncounter(testRoom, no);
  onTestFinished(game.dispose);
  function checkKit() {
    const { bag, selected } = game.loadout;
    expect(selected).toBe(2);
    expect(game.ammo).toMatchObject({ magazine: 12, reserve: 108 });
    expect([...bag.equipped.values()].map(item => item.definition)).toEqual(["pistol", "blade"]);
    expect(bag.equipped.get(2)).toMatchObject({ rarity: "common", attributes: {} });
    expect(bag.pack.slots).toHaveLength(0);
  }
  checkKit();
  game.advance(dt, idle, () => true);
  expect(game.ammo.magazine).toBe(11);
  game.loadout.bag.pack.add(game.loadout.bag.make("rifle"));
  game.reset();
  checkKit();
});
