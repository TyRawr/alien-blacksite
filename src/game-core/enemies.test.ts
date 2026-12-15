import { testCover } from "../physics/test-movement";
import { expect, test, vi } from "vitest";
import { crawler, createEnemies } from "./enemies";
import { aimAt, createPlayer } from "./player";
import { assaultRifle, createProjectiles } from "./projectiles";
import { testRoom } from "./room";

test("room spawns receive stable ids, copied positions and configured health", () => {
  const enemies = createEnemies(testRoom.enemySpawns, { ...crawler, maxHealth: 70 });
  const all = [...enemies.active];
  expect(all.length).toBeGreaterThanOrEqual(3);
  expect(new Set(all.map(e => e.id)).size).toBe(all.length);
  for (const [i, enemy] of all.entries()) {
    expect(enemy.health).toBe(70);
    expect(enemy.position).toEqual(testRoom.enemySpawns[i]);
    expect(enemy.position).not.toBe(testRoom.enemySpawns[i]);
  }
  const id = all[1].id;
  enemies.damage(all[0], 70);
  expect([...enemies.active][0].id).toBe(id);
});

test("lethal damage removes the enemy before notifying once, even on overkill", () => {
  const onDeath = vi.fn();
  const enemies = createEnemies(testRoom.enemySpawns, crawler, onDeath);
  const [enemy] = enemies.active;
  onDeath.mockImplementation(() => expect(enemies.active.has(enemy)).toBe(false));
  enemies.damage(enemy, -10);
  expect(enemy.health).toBe(100);
  enemies.damage(enemy, 999);
  enemies.damage(enemy, 25);
  expect(enemy.health).toBe(0);
  expect(onDeath).toHaveBeenCalledExactlyOnceWith(enemy);
});

const wall = { x: 4, z: 0, width: 0.2, depth: 4, height: 1 };

function fireAt(xs: number[], wallX = 4) {
  const enemies = createEnemies(xs.map(x => ({ x, z: 0 })));
  const player = createPlayer({ x: 0, z: 0 });
  aimAt(player, wall);
  const shots = createProjectiles({ ...assaultRifle, speed: 600, damage: 37 },
    64, testCover([{ ...wall, x: wallX }]), enemies);
  shots.step(player, true, 1 / 60);
  shots.step(player, false, 1 / 60);
  expect(shots.active.size).toBe(0);
  return [...enemies.active].map(enemy => enemy.health);
}

test("a swept shot hits only the closest enemy before a wall", () => {
  expect(fireAt([6, 3, 2])).toEqual([100, 100, 63]);
  expect(fireAt([6])).toEqual([100]);
});

test("the spawn segment also respects enemies and cover", () => {
  expect(fireAt([1, 2])).toEqual([63, 100]);
  expect(fireAt([1], 0.5)).toEqual([100]);
});

test("four default hits kill a stationary Crawler exactly once", () => {
  const onDeath = vi.fn();
  const enemies = createEnemies([{ x: 2, z: 0 }], crawler, onDeath);
  const [enemy] = enemies.active;
  const player = createPlayer({ x: 0, z: 0 });
  aimAt(player, enemy.position);
  const shots = createProjectiles(assaultRifle, 64, undefined, enemies);
  for (let tick = 0; tick < 24; tick++) {
    shots.step(player, true, 1 / 60);
    if (tick % 6 === 5) expect(enemy.health).toBe(100 - 25 * ((tick + 1) / 6));
  }
  expect(enemy.position).toEqual({ x: 2, z: 0 });
  expect(enemies.active.size).toBe(0);
  expect(onDeath).toHaveBeenCalledTimes(1);
});
