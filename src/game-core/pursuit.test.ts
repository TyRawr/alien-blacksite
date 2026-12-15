import { testMovement } from "../physics/test-movement";
import { expect, test, vi } from "vitest";
import { canOccupy, roomSolids } from "./collision";
import { crawler, createEnemies } from "./enemies";
import { createClearanceCheck, createNavigation, distance } from "./navigation";
import { aimAt, createPlayer } from "./player";
import { createProjectiles } from "./projectiles";
import { pursue } from "./pursuit";
import { testRoom } from "./room";

const dt = 1 / 60;
const obstacle = { x: 0, z: 0, width: 2, depth: 6, height: 1 };
const spawn = { x: -4, z: 0 };
const goal = { x: 4, z: 0 };
function navigation(obstacles = [obstacle]) {
  const room = { ...testRoom, obstacles };
  return { nav: createNavigation(room, roomSolids(room), crawler.radius), ...testMovement(room) };
}

test("detection, direct speed, elapsed time and stopping distance", () => {
  const { nav, moveEnemy } = navigation([]);
  const search = vi.spyOn(nav, "route");
  const { active } = createEnemies([spawn], { ...crawler, detectionRadius: 5 });
  const [enemy] = active;
  pursue(active, goal, dt, nav, moveEnemy);
  expect(enemy.state).toBe("Idle");
  expect(enemy.position).toEqual(spawn);
  const target = { x: 0, z: 0 };
  pursue(active, target, dt / 2, nav, moveEnemy);
  expect(enemy.state).toBe("Pursue");
  expect(distance(spawn, enemy.position)).toBeCloseTo(crawler.speed * dt / 2);
  for (let i = 0; i < 100; i++) pursue(active, target, dt, nav, moveEnemy);
  expect(distance(enemy.position, target)).toBeCloseTo(crawler.stopDistance);
  expect(search).not.toHaveBeenCalled();
});

test("pursuit clears a rectangular obstacle without entering blocked space", () => {
  const { nav, moveEnemy } = navigation();
  const { active } = createEnemies([spawn]);
  const [enemy] = active;
  expect(nav.clear(spawn, goal)).toBe(false);
  for (let i = 0; i < 300; i++) {
    pursue(active, goal, dt, nav, moveEnemy);
    expect(canOccupy(enemy.position, crawler.radius, nav.solids)).toBe(true);
    expect(distance(enemy.previous, enemy.position)).toBeLessThanOrEqual(crawler.speed * dt + 1e-8);
  }
  expect(distance(enemy.position, goal)).toBeCloseTo(crawler.stopDistance);
});

test("an unreachable player triggers bounded retries and death ends searches", () => {
  const { nav, moveEnemy } = navigation([{ ...obstacle, depth: 20 }]);
  const search = vi.spyOn(nav, "route");
  const enemies = createEnemies([spawn], { ...crawler, repathSeconds: 0.5 });
  const [enemy] = enemies.active;
  for (let i = 0; i < 120; i++) pursue(enemies.active, goal, dt, nav, moveEnemy);
  expect(search).toHaveBeenCalledTimes(4);
  expect(enemy.position).toEqual(spawn);
  enemies.damage(enemy, 100);
  expect(enemy.state).toBe("Dead");
  pursue(new Set([enemy]), goal, 1, nav, moveEnemy);
  expect(search).toHaveBeenCalledTimes(4);
  expect(enemy.position).toEqual(spawn);
});

test("Crawlers can leave wall contact and separate from identical starts", () => {
  const { nav, moveEnemy } = navigation();
  const edge = { x: -1.4, z: 0 };
  const { active } = createEnemies([edge, edge]);
  const [a, b] = active;
  for (let i = 0; i < 360; i++) pursue(active, goal, dt, nav, moveEnemy);
  expect(distance(a.position, b.position)).toBeGreaterThan(0.6);
  for (const e of active) expect(distance(e.position, goal)).toBeLessThan(2);
});

test("all room spawns reach the center and stay separated", () => {
  const { nav, moveEnemy } = navigation([...testRoom.obstacles]);
  const { active } = createEnemies(testRoom.enemySpawns);
  const center = { x: 0, z: 0 };
  for (let i = 0; i < 480; i++) {
    pursue(active, center, dt, nav, moveEnemy);
    for (const e of active) expect(canOccupy(e.position, crawler.radius, nav.solids)).toBe(true);
  }
  for (const e of active) {
    expect(distance(e.position, center)).toBeLessThan(2);
    for (const other of active) {
      if (e !== other) expect(distance(e.position, other.position)).toBeGreaterThan(0.6);
    }
  }
});

test("projectiles can kill a pursuing enemy", () => {
  const { nav, moveEnemy, castCover } = navigation([]);
  const enemies = createEnemies([spawn]);
  const [enemy] = enemies.active;
  const player = createPlayer(goal);
  aimAt(player, spawn);
  const shots = createProjectiles(undefined, undefined, castCover, enemies);
  for (let i = 0; i < 60; i++) {
    pursue(enemies.active, goal, dt, nav, moveEnemy);
    shots.step(player, true, dt);
  }
  expect(enemy.position.x).toBeGreaterThan(spawn.x);
  expect(enemy.state).toBe("Dead");
  expect(enemies.active.size).toBe(0);
});

test("pursuit reaches the player around the room from each spawn", () => {
  const { nav, moveEnemy } = navigation([...testRoom.obstacles]);
  for (const start of testRoom.enemySpawns) {
    for (const x of [-9, -6, -3, 0, 3, 6, 9]) {
      for (const z of [-9, -6, -3, 0, 3, 6, 9]) {
        const target = { x, z };
        if (!canOccupy(target, 0.45, nav.solids)) continue;
        const { active } = createEnemies([start], { ...crawler, detectionRadius: 30 });
        const [enemy] = active;
        for (let i = 0; i < 600 && distance(enemy.position, target) > 1.101; i++) {
          pursue(active, target, dt, nav, moveEnemy);
        }
        expect(distance(enemy.position, target), JSON.stringify({start,target,end:enemy.position})).toBeLessThan(1.102);
      }
    }
  }
});

test("a moving player can draw a Crawler off a detour into direct pursuit", () => {
  const { nav, moveEnemy } = navigation();
  const { active } = createEnemies([spawn]);
  const [enemy] = active;
  pursue(active, goal, dt, nav, moveEnemy);
  expect(enemy.path.length).toBeGreaterThan(0);
  const target = { x: -8, z: 0 };
  const before = distance(enemy.position, target);
  pursue(active, target, dt, nav, moveEnemy);
  expect(enemy.path).toHaveLength(0);
  expect(distance(enemy.position, target)).toBeLessThan(before);
});

test("route clearance keeps corner tangents open and rejects clipped shortcuts", () => {
  const clear = createClearanceCheck([obstacle], 0.5);
  // Travel diagonally across the rounded clearance at the (+1,+3) corner.
  function crosses(offset: number) {
    const d = offset / Math.SQRT2;
    return clear({ x: 1 + d - 0.1, z: 3 + d + 0.1 }, { x: 1 + d + 0.1, z: 3 + d - 0.1 });
  }
  expect(crosses(0.5)).toBe(true);
  expect(crosses(0.49)).toBe(false);
  const inside = { x: 1.3, z: 3.3 };
  expect(clear(inside, inside)).toBe(false);
  const outside = { x: 1.4, z: 3.4 };
  expect(clear(outside, outside)).toBe(true);
});
