import { expect, test } from "vitest";
import { testCover, testMovement } from "../physics/test-movement";
import { createEnemies } from "./enemies";
import { createPlayer, createSimulation } from "./player";
import { createProjectiles, flamethrower, assaultRifle } from "./projectiles";
import { tickSeconds as dt } from "./time";

function setup(points = [{ x: 3, z: 0 }], wall?: number) {
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  const enemies = createEnemies(points);
  const cover = testCover(wall ? [{ x: wall, z: 0, width: .1, depth: 4, height: 2 }] : []);
  const shots = createProjectiles(flamethrower, 64, cover, enemies);
  function ticks(count: number, fire = false) {
    for (let i = 0; i < count; i++) shots.step(player, fire, dt);
  }
  return { shots, player, enemies, ticks };
}

test("a fuel pulse ignites each exposed body once within the cone and range", () => {
  const { shots, enemies, ticks } = setup([{ x: 3, z: -.5 }, { x: 3, z: .5 },
    { x: 2, z: 2 }, { x: -1, z: 0 }, { x: 7, z: 0 }]);
  ticks(1, true);
  expect([...enemies.active].map(e => e.health)).toEqual([92, 92, 100, 100, 100]);
  expect(shots.stats).toEqual({ shotsFired: 1, hits: 2 });
  expect(shots.flames.burning.size).toBe(2);
  expect(shots.active.size).toBe(0);
});

test.each([.5, 2])("walls at %s stop both ignition and the visible flame", wall => {
  const { shots, ticks } = setup(undefined, wall);
  ticks(1, true);
  expect(shots.flames.burning.size).toBe(0);
  expect(shots.flames.jet!.ends.every(end => end.x < wall)).toBe(true);
});

test("after switching weapons the burn continues for four ticks, then expires", () => {
  const { shots, enemies, ticks } = setup();
  const [enemy] = enemies.active;
  ticks(1, true);
  shots.equip(assaultRifle, 30);
  ticks(29);
  expect(enemy.health).toBe(92);
  ticks(1);
  expect(enemy.health).toBe(87);
  ticks(90);
  expect(enemy.health).toBe(72);
  expect(shots.flames.burning.size).toBe(0);
  ticks(60);
  expect(enemy.health).toBe(72);
});

test("repeated hits cap at three and refresh the tail without delaying damage", () => {
  const { enemies, shots, ticks } = setup();
  const [enemy] = enemies.active;
  ticks(7, true);
  expect(shots.flames.burning.get(enemy)?.stacks).toBe(2);
  ticks(12, true);
  expect(shots.flames.burning.get(enemy)?.stacks).toBe(3);
  ticks(12);
  expect(enemy.health).toBe(100 - 32 - 7);
  ticks(90);
  expect(enemy.health).toBe(40);
  expect(shots.flames.burning.size).toBe(1);
  ticks(18);
  expect(shots.flames.burning.size).toBe(0);
});

test.each([30, 60, 120])("a full tank lasts five seconds at %i FPS and refills from reserve", fps => {
  const { shots, player, ticks } = setup([]);
  const sim = createSimulation(player, testMovement());
  for (let frame = 0; frame < fps * 5; frame++)
    sim.advance(1 / fps, { right: 0, up: 0 }, seconds => shots.step(player, true, seconds));
  expect(shots.flames.pulses).toBe(50);
  expect(shots.ammo.magazine).toBe(0);
  ticks(1, true);
  ticks(132);
  expect(shots.ammo).toMatchObject({ magazine: 50, reserve: 70 });
});

test("a delayed burn kill awards one death with no extra shot or impact", () => {
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  let kills = 0;
  const enemies = createEnemies([{ x: 2, z: 0 }], undefined, () => kills++);
  const [enemy] = enemies.active;
  enemy.health = 12;
  const shots = createProjectiles(flamethrower, 64, undefined, enemies);
  shots.step(player, true, dt);
  for (let i = 0; i < 130; i++) shots.step(player, false, dt);
  expect(kills).toBe(1);
  expect(shots.stats).toEqual({ shotsFired: 1, hits: 1 });
  expect(shots.flames.burning.size).toBe(0);
});

test("the center of an unobstructed jet reaches 6.5 units and ignites distant enemies", () => {
  const open = setup([]);
  open.ticks(1, true);
  const jet = open.shots.flames.jet!;
  expect(jet.ends[Math.floor(jet.ends.length / 2)].x).toBeCloseTo(6.5);
  const { ticks, shots } = setup([{ x: 6.4, z: 0 }]);
  ticks(1, true);
  expect(shots.flames.burning.size).toBe(1);
});
