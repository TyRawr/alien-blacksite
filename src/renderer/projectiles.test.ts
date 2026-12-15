import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { expect, test } from "vitest";
import { createPlayer } from "../game-core/player";
import { assaultRifle, createProjectiles } from "../game-core/projectiles";
import { createProjectileView } from "./projectiles";

test("60 simulated seconds of continuous fire keep mesh counts bounded", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const sync = createProjectileView(scene);
    const shots = createProjectiles({ ...assaultRifle, magazineCapacity: 600 });
    const player = createPlayer({ x: 0, z: 0 });
    const materials = scene.materials.length;
    let peak = 0;
    for (let tick = 0; tick < 60 * 60 + 90; tick++) {
      shots.step(player, tick < 3600, 1 / 60);
      sync(shots.active, 0.5);
      peak = Math.max(peak, scene.meshes.length);
      expect(scene.meshes.length).toBe(shots.active.size);
    }
    expect(peak).toBe(15);
    expect(scene.meshes).toHaveLength(0);
    expect(scene.geometries).toHaveLength(0);
    expect(scene.materials.length).toBe(materials);
  } finally {
    engine.dispose();
  }
});

test("the streak ends at the simulated tip and is disposed on impact", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const sync = createProjectileView(scene);
    const wall = { x: 0, z: 1.2, width: 3, depth: 0.4, height: 1 };
    const shots = createProjectiles(undefined, undefined, [wall]);
    const player = createPlayer({ x: 0, z: 0 });
    player.aim = { x: 0, z: 1 };
    shots.step(player, true, 1 / 60);
    sync(shots.active, 1);
    const [mesh] = scene.meshes;
    mesh.computeWorldMatrix(true);
    expect(mesh.getBoundingInfo().boundingBox.maximumWorld.z).toBeCloseTo(0.8);
    shots.step(player, false, 1 / 60);
    sync(shots.active, 1);
    expect(mesh.isDisposed()).toBe(true);
    expect(scene.meshes).toHaveLength(0);
  } finally {
    engine.dispose();
  }
});
