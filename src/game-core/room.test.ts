import { expect, test } from "vitest";
import { perimeter, testRoom as room } from "./room";

test("spawn points are distinct and clear of walls and obstacles", () => {
  const spawns = [room.playerSpawn, ...room.enemySpawns];
  expect(room.enemySpawns.length).toBeGreaterThanOrEqual(3);
  expect(new Set(spawns.map(p => `${p.x},${p.z}`)).size).toBe(spawns.length);
  for (const point of spawns) {
    expect(Math.abs(point.x)).toBeLessThan(room.width / 2 - room.wallThickness);
    expect(Math.abs(point.z)).toBeLessThan(room.depth / 2 - room.wallThickness);
    for (const block of room.obstacles) {
      expect(Math.abs(point.x - block.x) > block.width / 2 ||
        Math.abs(point.z - block.z) > block.depth / 2).toBe(true);
    }
  }
});

test("blocks fit within the floor without overlapping each other", () => {
  expect(room.obstacles.length).toBeGreaterThanOrEqual(3);
  const blocks = [...perimeter(room), ...room.obstacles];
  for (const [i, a] of blocks.entries()) {
    expect(Math.abs(a.x) + a.width / 2).toBeLessThanOrEqual(room.width / 2);
    expect(Math.abs(a.z) + a.depth / 2).toBeLessThanOrEqual(room.depth / 2);
    for (const b of blocks.slice(i + 1)) {
      expect(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 ||
        Math.abs(a.z - b.z) >= (a.depth + b.depth) / 2).toBe(true);
    }
  }
});
