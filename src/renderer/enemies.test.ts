import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { createPlayer } from "../game-core/player";
import { createPlayerView } from "./player";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test } from "vitest";
import { createEnemies } from "../game-core/enemies";
import { testRoom } from "../game-core/room";
import { createEnemyView } from "./enemies";
import { createScene } from "./scene";

test("three Crawlers render, flash individually and release their meshes on death", () => {
  const engine = new NullEngine();
  try {
    const { scene, camera, flashlightSurfaces } = createScene(engine);
    const { beam } = createPlayerView(camera, createPlayer(testRoom.playerSpawn), flashlightSurfaces);
    const baseline = scene.meshes.length;
    const enemies = createEnemies(testRoom.enemySpawns);
    const sync = createEnemyView(scene, beam);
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
    const red = mesh.material as StandardMaterial;
    expect(red.emissiveColor.r).toBeLessThan(0.05);
    expect(mesh.lightSources).toContain(beam);
    expect(beam.includedOnlyMeshes).toHaveLength(flashlightSurfaces.length + 3);
    enemies.damage(first, 25);
    sync(enemies.active, 1 / 60);
    expect(mesh.material?.name).toBe("crawler-hit");
    expect(scene.getMeshByName("crawler-1")!.material).toBe(red);
    sync(enemies.active, 0.1);
    expect(mesh.material).toBe(red);
    for (const enemy of enemies.active) enemies.damage(enemy, 100);
    sync(enemies.active, 0);
    expect(mesh.isDisposed()).toBe(true);
    expect(beam.includedOnlyMeshes).toHaveLength(flashlightSurfaces.length);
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
    expect((mesh.material as StandardMaterial).disableLighting).toBe(true);
    const size = mesh.scaling.x;
    enemy.attackRemaining = 0.1;
    sync(enemies.active, 0.3);
    expect(mesh.scaling.x).toBeGreaterThan(size);
    mesh.computeWorldMatrix(true);
    expect(mesh.getBoundingInfo().boundingBox.minimumWorld.y).toBeCloseTo(0);
    enemy.state = "AttackRecovery";
    sync(enemies.active, 0.1);
    expect(mesh.material?.name).toBe("crawler");
    expect(mesh.scaling.x).toBe(1);
  } finally {
    engine.dispose();
  }
});
