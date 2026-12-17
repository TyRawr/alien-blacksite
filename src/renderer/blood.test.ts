import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { expect, onTestFinished, test, vi } from "vitest";
import { createEnemies, rangedCrawler } from "../game-core/enemies";
import { createEnemyView } from "./enemies";

function setup() {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const scene = new Scene(engine);
  const buffers = vi.spyOn(Mesh.prototype, "thinInstanceSetBuffer");
  const sync = createEnemyView(scene, undefined, { x: -3, z: 0 });
  const blood = scene.getMeshByName("blood") as Mesh;
  const colors = buffers.mock.calls.find(([kind]) => kind === "color")![1]!;
  buffers.mockRestore();
  const enemies = createEnemies([{ x: 0, z: 0 }]);
  const [first] = enemies.active;
  sync(enemies.active, 0);
  return { sync, blood, colors, enemies, first };
}

test("a hit sprays droplets which settle, persist and clear on restart", () => {
  const { sync, blood, enemies, first } = setup();
  expect(blood.isEnabled()).toBe(false);
  enemies.damage(first, 20);
  sync(enemies.active, .05);
  expect(blood.isEnabled()).toBe(true);
  const count = blood.thinInstanceCount;
  expect(count).toBeGreaterThan(1);
  expect(blood.thinInstanceGetWorldMatrices().every(m => m.getTranslation().y > .4)).toBe(true);
  sync(enemies.active, .7);
  const marks = blood.thinInstanceGetWorldMatrices();
  expect(marks.every(m => m.getTranslation().y < .02)).toBe(true);
  expect(marks.some(m => m.getTranslation().x > .1)).toBe(true);
  sync(enemies.active, 30);
  expect(blood.thinInstanceCount).toBe(count);
  sync.reset();
  sync(new Set(), 0);
  expect(blood.thinInstanceCount).toBe(0);
  expect(blood.isEnabled()).toBe(false);
});

test("kills leave unique patterns with crimson Crawler and violet Spitter blood", () => {
  const { sync, blood, colors, enemies, first } = setup();
  const [second] = enemies.spawnGroup([{ x: 0, z: 0 }]);
  const [spitter] = enemies.spawnGroup([{ x: 4, z: 0 }], rangedCrawler);
  sync(enemies.active, 0);
  enemies.damage(first, 100);
  sync(enemies.active, 1);
  const count = blood.thinInstanceCount;
  expect(count).toBeGreaterThan(8);
  enemies.damage(second, 100);
  enemies.damage(spitter, 100);
  sync(enemies.active, 1);
  const marks = blood.thinInstanceGetWorldMatrices();
  expect(marks[0].getTranslation().equals(marks[count].getTranslation())).toBe(false);
  expect(colors[0]).toBeGreaterThan(colors[2]);
  expect(colors[count * 8 + 2]).toBeGreaterThan(colors[count * 8]);
  expect(blood.thinInstanceCount).toBe(3 * count);
});

test("spray stops at walls and reuses the oldest slots during sustained combat", () => {
  const { sync, blood, enemies, first } = setup();
  const wall = { x: .55, z: 0, width: .2, depth: 6, height: 2.4 };
  enemies.damage(first, 100);
  sync(enemies.active, 1, 1, [wall]);
  expect(blood.thinInstanceGetWorldMatrices().every(m => m.getTranslation().x < .45)).toBe(true);
  for (let i = 0; i < 40; i++) {
    const [enemy] = enemies.spawnGroup([{ x: 2, z: 0 }]);
    sync(enemies.active, 0);
    enemies.damage(enemy, 100);
    sync(enemies.active, 1);
  }
  expect(blood.thinInstanceCount).toBe(1024);
  expect(blood.getScene().meshes).toEqual([blood]);
});
