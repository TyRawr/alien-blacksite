import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test } from "vitest";
import { createEnemies } from "../game-core/enemies";
import { testRoom } from "../game-core/room";
import { createEnemyView } from "./enemies";
import { createScene } from "./scene";

test("three Crawlers render, flash individually and release their meshes on death", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const baseline = scene.meshes.length;
    const enemies = createEnemies(testRoom.enemySpawns);
    const sync = createEnemyView(scene);
    sync(enemies.active, 0);
    scene.render();
    expect(scene.meshes.length).toBe(baseline + 3);
    const [first] = enemies.active;
    const mesh = scene.getMeshByName("crawler-0")!;
    expect(mesh.position.x).toBe(first.position.x);
    expect(mesh.position.z).toBe(first.position.z);
    first.position.x += 2;
    sync(enemies.active, 1 / 60, 0.5);
    expect(mesh.position.x).toBeCloseTo(first.previous.x + 1);
    const red = mesh.material;
    enemies.damage(first, 25);
    sync(enemies.active, 1 / 60);
    expect(mesh.material?.name).toBe("crawler-hit");
    expect(scene.getMeshByName("crawler-1")!.material).toBe(red);
    sync(enemies.active, 0.1);
    expect(mesh.material).toBe(red);
    for (const enemy of enemies.active) enemies.damage(enemy, 100);
    sync(enemies.active, 0);
    expect(mesh.isDisposed()).toBe(true);
    expect(scene.meshes.length).toBe(baseline);
  } finally {
    engine.dispose();
  }
});

test("windup grows and turns gold, then resets on recovery", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const enemies = createEnemies(testRoom.enemySpawns);
    const [enemy] = enemies.active;
    const sync = createEnemyView(scene);
    enemy.state = "AttackWindup";
    enemy.attackRemaining = 0.4;
    sync(enemies.active, 0);
    const mesh = scene.getMeshByName("crawler-0")!;
    expect(mesh.material?.name).toBe("crawler-windup");
    const size = mesh.scaling.x;
    enemy.attackRemaining = 0.1;
    sync(enemies.active, 0.3);
    expect(mesh.scaling.x).toBeGreaterThan(size);
    enemy.state = "AttackRecovery";
    sync(enemies.active, 0.1);
    expect(mesh.material?.name).toBe("crawler");
    expect(mesh.scaling.x).toBe(1);
  } finally {
    engine.dispose();
  }
});
