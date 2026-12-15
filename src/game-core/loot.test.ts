import { expect, test, vi } from "vitest";
import { createEncounter } from "./encounter";
import { createFacility } from "./facility";
import { aimAt, damagePlayer } from "./player";

const idle = { up: 0, right: 0 };
const no = () => false;
const dt = 1 / 60;

function kill(roll: number) {
  const [entry, combat] = createFacility();
  entry.enemySpawns = [{ x: -4, z: -4 }];
  const random = vi.fn(() => roll);
  const game = createEncounter(entry, no, [combat], no, random);
  const [enemy] = game.enemies;
  aimAt(game.player, enemy.position);
  game.advance(0.5, idle, () => true);
  expect(game.enemies.size).toBe(0);
  expect(random).toHaveBeenCalledTimes(1);
  expect(game.stats).toMatchObject({ enemiesDefeated: 1, shotsFired: 5, hits: 4 });
  const tick = () => game.advance(dt, idle, no);
  return { game, tick, enemy };
}

test.each([
  [0, undefined], [0.59999, undefined], [0.6, "ammo"], [0.79999, "ammo"],
  [0.8, "health"], [0.91999, "health"], [0.92, "energy"], [0.99999, "energy"],
] as const)("a death with roll %f produces at most one drop", (roll, type) => {
  const { game, enemy } = kill(roll);
  expect(game.pickups.size).toBe(type ? 1 : 0);
  const [pickup] = game.pickups;
  expect(pickup?.definition.type).toBe(type);
  if (pickup) expect(pickup.position).toEqual(enemy.position);
});

test.each([0.6, 0.8, 0.92])("full resources preserve loot and partial gains clamp once (%f)", roll => {
  const { game, tick, enemy } = kill(roll);
  game.ammo.reserve = 240;
  game.player.position = { ...enemy.position };
  tick();
  expect(game.pickups.size).toBe(1);
  game.player.health = 95;
  game.ammo.reserve = 235;
  game.energy.current = 95;
  game.energy.delay = 2;
  tick();
  expect(game.pickups.size).toBe(0);
  expect(game.pickupFeedback?.amount).toBe(5);
  expect(game.player.health).toBe(roll === 0.8 ? 100 : 95);
  expect(game.ammo.reserve).toBe(roll === 0.6 ? 240 : 235);
  expect(game.energy.current).toBe(roll === 0.92 ? 100 : 95);
  game.player.health = game.ammo.reserve = game.energy.current = 50;
  game.advance(1.6, idle, no);
  expect([game.player.health, game.ammo.reserve, game.energy.current]).toEqual([50, 50, 50]);
  expect(game.pickupFeedback).toBeUndefined();
});

test("loot survives room changes and restores reserve only within range", () => {
  const { game, tick } = kill(0.7);
  game.player.position = { x: 8.2, z: 0 };
  tick();
  expect(game.currentRoom.id).toBe("combat");
  const drop = [...game.pickups][0].position;
  game.player.position = { x: drop.x - 0.81, z: drop.z };
  tick();
  expect(game.currentRoom.id).toBe("entry");
  expect(game.pickups.size).toBe(1);
  const magazine = game.ammo.magazine;
  game.player.position.x = drop.x - 0.79;
  tick();
  expect(game.ammo.reserve).toBe(150);
  expect(game.ammo.magazine).toBe(magazine);
});

test("death prevents collection and restart removes drops", () => {
  const { game, tick, enemy } = kill(0.8);
  game.player.position = { ...enemy.position };
  damagePlayer(game.player, 100);
  tick();
  expect(game.pickups.size).toBe(1);
  expect(game.player.health).toBe(0);
  game.reset();
  expect(game.pickups.size).toBe(0);
  expect(game.pickupFeedback).toBeUndefined();
});

test.each([0.8, 0.92])("restores 25 health or energy when capacity allows (%f)", roll => {
  const { game, tick, enemy } = kill(roll);
  game.player.position = { ...enemy.position };
  game.player.health = game.energy.current = 40;
  game.energy.delay = 1;
  tick();
  expect(game.player.health).toBe(roll === 0.8 ? 65 : 40);
  expect(game.energy.current).toBe(roll === 0.92 ? 65 : 40);
});

test("a pickup restores Energy without bypassing the sprint release requirement", () => {
  const { game, tick } = kill(0.95);
  game.energy.current = 0;
  game.energy.exhausted = true;
  game.energy.delay = 1.5;
  game.setSprint(true);
  game.player.position = { ...[...game.pickups][0].position };
  tick();
  expect(game.energy.current).toBe(25);
  expect(game.energy.delay).toBeCloseTo(1.5 - dt);
  game.advance(dt, { right: 1, up: -1 }, no);
  expect(game.energy.active).toBe(false);
  game.setSprint(false);
  game.setSprint(true);
  game.advance(dt, { right: 1, up: -1 }, no);
  expect(game.energy.active).toBe(true);
});
