import { testCover, testMovement } from "../physics/test-movement";
import { expect, test } from "vitest";
import { canOccupy, roomSolids, segmentBlocked } from "./collision";
import { aimAt, createPlayer, createSimulation } from "./player";
import { assaultRifle, createProjectiles } from "./projectiles";
import { projectileHit } from "../physics/hits";
import { testRoom } from "./room";

const solids = roomSolids(testRoom);
const radius = createPlayer(testRoom.playerSpawn).radius;
const thin = { x: 2, z: 0, width: 0.02, depth: 2, height: 1 };

test("all spawns have clearance for the full collider", () => {
  for (const spawn of [testRoom.playerSpawn, ...testRoom.enemySpawns]) {
    expect(canOccupy(spawn, radius, solids)).toBe(true);
  }
});

test.each([30, 60, 144])("room corners stay solid at %i FPS", fps => {
  const player = createPlayer(testRoom.playerSpawn);
  const simulation = createSimulation(player, testMovement(testRoom));
  for (let i = 0; i < fps * 2; i++) simulation.advance(1 / fps, { right: 0, up: -1 });
  expect(player.position.x).toBeCloseTo(9.15);
  expect(player.position.z).toBeCloseTo(-9.15);
  expect(canOccupy(player.position, radius, solids)).toBe(true);
  simulation.advance(0.5, { right: 1, up: 0 });
  expect(player.position.x).toBeCloseTo(9.15);
  expect(player.position.z).toBeGreaterThan(-9.15);
});

test("all four perimeter faces stop large movements", () => {
  const motion = testMovement();
  for (const axis of ["x", "z"] as const) {
    for (const sign of [-1, 1]) {
      const p = { x: 0, z: 0 };
      const delta = { x: 0, z: 0 };
      delta[axis] = sign * 50;
      motion.movePlayer(p, delta, 0.5);
      expect(p[axis]).toBeCloseTo(sign * 9.1);
    }
  }
});

test("a capsule clears a rounded corner and can back out", () => {
  const motion = testMovement({ ...testRoom, obstacles: [thin] });
  const p = { x: 0, z: 1.3 };
  motion.movePlayer(p, { x: 1.60, z: 0 }, 0.5);
  expect(p.x).toBeCloseTo(1.99 - 0.4);
  expect(canOccupy(p, 0.5, [thin])).toBe(true);
  expect(canOccupy({ ...p, x: p.x + 0.01 }, 0.5, [thin])).toBe(false);
  motion.movePlayer(p, { x: -1, z: 0 }, 0.5);
  expect(p.x).toBeCloseTo(0.59);
});

test("a thin obstacle stops entry but permits sliding", () => {
  const motion = testMovement({ ...testRoom, obstacles: [thin] });
  const p = { x: 0, z: 0 };
  motion.movePlayer(p, { x: 10, z: -0.7 }, radius);
  expect(p.x).toBeCloseTo(1.99 - radius);
  expect(p.z).toBeCloseTo(-0.7);
});

test("Rapier resolves the nearest obstacle from either direction", () => {
  const far = { ...thin, x: 6 };
  const a = { x: 0, z: 0 };
  const b = { x: 8, z: 0 };
  for (const obstacles of [[far, thin], [thin, far]]) {
    const { castCover } = testMovement({ ...testRoom, obstacles });
    expect(projectileHit(a, b, 0.9, castCover, [])?.point.x).toBeCloseTo(1.99);
    expect(projectileHit(b, a, 0.9, castCover, [])?.point.x).toBeCloseTo(6.01);
  }
});

test("planar visibility handles parallel, short and stationary segments", () => {
  const a = { x: 0, z: 0 };
  expect(segmentBlocked(a, { x: 0, z: 5 }, [thin])).toBe(false);
  expect(segmentBlocked(a, { x: 1, z: 0 }, [thin])).toBe(false);
  expect(segmentBlocked(thin, thin, [thin])).toBe(true);
  expect(segmentBlocked(a, { x: 4, z: 0 }, [thin])).toBe(true);
});

test("fast shots stop at first contact and cannot spawn across a wall", () => {
  const player = createPlayer({ x: 0, z: 0 });
  aimAt(player, thin);
  const shots = createProjectiles({ ...assaultRifle, speed: 1200 }, 64, testCover([thin]));
  shots.step(player, true, 1 / 60);
  const [shot] = shots.active;
  shots.step(player, false, 1 / 60);
  expect(shot.position.x).toBeCloseTo(1.99);
  expect(shots.active.size).toBe(0);
  player.position.x = 1.5;
  shots.step(player, true, 0.2);
  expect(shots.active.size).toBe(0);
});
