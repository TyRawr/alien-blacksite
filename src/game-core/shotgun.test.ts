import { expect, test } from "vitest";
import { testCover } from "../physics/test-movement";
import { createEnemies } from "./enemies";
import { createPlayer } from "./player";
import { createProjectiles, shotgun } from "./projectiles";
import { tickSeconds as dt } from "./time";
import { starterBackpack } from "./backpack";
import { createLoadout, initialLoadout, switchTicks } from "./loadout";
import { effectiveStats } from "./equipment-stats";

function setup(points: { x: number; z: number }[] = [], blocked = false) {
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  const enemies = createEnemies(points);
  const cover = testCover(blocked ? [{ x: 1.5, z: 0, height: 2, width: .2, depth: 6 }] : []);
  const shots = createProjectiles(shotgun, 64, cover, enemies);
  return { player, enemies, shots };
}

test("one shell fans out symmetrically and damages each exposed target once", () => {
  const { shots, player, enemies } = setup([{ x: 2.9, z: -.65 }, { x: 2.9, z: .65 }, { x: 3, z: 2 }, { x: -1, z: 0 }]);
  shots.step(player, true, dt);
  expect(shots.active.size).toBe(11);
  const angles = [...shots.active].map(s => Math.atan2(s.velocity.z, s.velocity.x) * 180 / Math.PI);
  expect(angles[0]).toBeCloseTo(-22.5);
  expect(angles.at(-1)).toBeCloseTo(22.5);
  expect(shots.ammo.magazine).toBe(3);
  for (let i = 0; i < 30; i++) shots.step(player, false, dt);
  expect([...enemies.active].map(e => e.health)).toEqual([12.5, 12.5, 100, 100]);
  expect(shots.stats).toEqual({ shotsFired: 1, hits: 2 });
  expect(shots.active.size).toBe(0);
});

test.for([[1, 87.5], [3, 87.5], [6, 44], [9, 0], [10, 0]])("target at %i takes %f damage", ([x, damage]) => {
  const { shots, player, enemies } = setup([{ x, z: 0 }]);
  shots.step(player, true, dt);
  player.position.x = 4;
  for (let i = 0; i < 30; i++) shots.step(player, false, dt);
  expect([...enemies.active][0].health).toBe(100 - damage);
});

test("cover blocks pellets and holding fire spends four shells before reloading", () => {
  const { shots, player, enemies } = setup([{ x: 2.5, z: 0 }], true);
  for (let i = 0; i < 210; i++) shots.step(player, true, dt);
  expect(shots.shotgunShots).toBe(4);
  expect(shots.ammo.magazine).toBe(0);
  expect(shots.ammo.reloadRemaining).toBeGreaterThan(0);
  expect([...enemies.active][0].health).toBe(100);
  for (let i = 0; i < 130; i++) shots.step(player, false, dt);
  expect(shots.ammo.magazine).toBe(4);
  expect(shots.ammo.reserve).toBe(116);
});

test("switching primary slots preserves shells and restores shotgun stats", () => {
  const bag = starterBackpack();
  bag.equipped.set(0, bag.make("rifle"));
  const gun = bag.make("shotgun");
  gun.attributes = { damage: 2 };
  bag.equipped.set(1, gun);
  const shots = createProjectiles();
  const loadout = createLoadout(shots, initialLoadout(bag), index =>
    shots.applyStats(effectiveStats(bag.equipped, index).ranged));
  function select(index: number) {
    loadout.tick(index);
    for (let i = 0; i < switchTicks; i++) loadout.tick();
  }
  select(1);
  expect(shots.weapon.damage).toBe(89.5);
  shots.step(createPlayer({ x: 0, z: 0 }), true, dt);
  select(0);
  expect(shots.ammo.magazine).toBe(30);
  select(1);
  expect(shots.ammo.magazine).toBe(3);
  expect(shots.weapon.reloadSeconds).toBe(2.1);
});
