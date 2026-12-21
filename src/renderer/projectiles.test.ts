import { createExplosionView } from "./explosions";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { testCover } from "../physics/test-movement";
import { Ray } from "@babylonjs/core/Culling/ray";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { createEncounter } from "../game-core/encounter";
import { createFacility } from "../game-core/facility";
import { createEnemyView } from "./enemies";
import { createScene } from "./scene";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { expect, test } from "vitest";
import { createPlayer } from "../game-core/player";
import { assaultRifle, createProjectiles, grenadeLauncher } from "../game-core/projectiles";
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
    const shots = createProjectiles({ ...assaultRifle, muzzleHeight: 0.75 }, undefined, testCover([wall]));
    const player = createPlayer({ x: 0, z: 0 });
    player.aim = { x: 0, z: 1 };
    shots.step(player, true, 1 / 60);
    sync(shots.active, 1);
    const [mesh] = scene.meshes;
    expect(mesh.position.y).toBeCloseTo(0.75);
    const halfSize = mesh.getBoundingInfo().boundingBox.extendSize;
    expect(halfSize.x * 2).toBeCloseTo(0.09, 5);
    expect(halfSize.y * 2).toBeCloseTo(0.09, 5);
    expect(halfSize.z * 2).toBeCloseTo(0.325, 5);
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

test("a level shot intersects a grounded Crawler and closed boundaries at its displayed height", () => {
  const engine = new NullEngine();
  try {
    const [entry, combat, final] = createFacility();
    const game = createEncounter(entry, () => {}, [combat, final]);
    const { scene, updateBarriers } = createScene(engine, entry, [combat, final]);
    const idle = { right: 0, up: 0 };
    game.player.position = { x: 10, z: 2 };
    game.player.aim = { x: 1, z: 0 };
    game.advance(1 / 60, idle, () => false);
    const [enemy] = game.enemies;
    enemy.position = { x: 12, z: 2 };
    enemy.state = "AttackRecovery";
    enemy.attackRemaining = 0.5;
    game.advance(1 / 60, idle, () => true);
    updateBarriers(game.barriers);
    createEnemyView(scene)(game.enemies, 0);
    createProjectileView(scene)(game.shots, 1);
    scene.render();

    const shot = scene.getMeshByName("projectile")!;
    const target = scene.getMeshByName(`crawler-${enemy.id}`)!;
    const ray = new Ray(shot.position, new Vector3(1, 0, 0));
    expect(ray.intersectsMesh(target).hit).toBe(true);
    const bounds = target.getBoundingInfo().boundingBox;
    expect(target.getHierarchyBoundingVectors().min.y).toBeCloseTo(0);
    expect(bounds.maximumWorld.y).toBeGreaterThan(shot.getBoundingInfo().boundingBox.maximumWorld.y);
    const gates = scene.meshes.filter(mesh => mesh.name === "lockdown");
    expect(gates).toHaveLength(2);
    for (const mesh of scene.meshes) {
      if (mesh.name.startsWith("wall-") || mesh.name === "lockdown") {
        expect(mesh.getBoundingInfo().boundingBox.maximumWorld.y)
          .toBeGreaterThan(shot.getBoundingInfo().boundingBox.maximumWorld.y);
      }
    }
    game.advance(0.05, idle, () => false);
    expect(enemy.health).toBe(enemy.definition.maxHealth - game.weapon.damage);
  } finally {
    engine.dispose();
  }
});

test("ranged windup releases a glossy spit droplet at the simulated low height", () => {
  const engine = new NullEngine();
  const [entry, ...others] = createFacility();
  const game = createEncounter(entry, () => {}, others);
  try {
    const scene = new Scene(engine);
    const enemies = createEnemyView(scene);
    const hostile = createProjectileView(scene, true);
    const idle = { right: 0, up: 0 };
    game.player.position = { x: 9, z: 0 };
    game.advance(0.2, idle, () => false);
    enemies(game.enemies, 0.2);
    const shooter = scene.getMeshByName("crawler-0")!;
    expect(shooter.material?.name).toBe("spitter");
    expect(shooter.scaling.asArray()).toEqual([1, 1, 1]);
    expect(shooter.getChildMeshes().find(part => part.name === "eyes")?.material?.name).toBe("crawler-charge");
    expect(game.spitterAttacked).toBe(false);
    game.advance(0.8, idle, () => false);
    expect(game.spitterAttacked).toBe(true);
    expect(game.crawlerAttacked).toBe(false);
    hostile(game.enemyShots, 1);
    const mesh = scene.getMeshByName("enemy-projectile")!;
    const surface = mesh.material as StandardMaterial;
    expect(surface.disableLighting).toBe(false);
    expect(surface.alpha).toBeLessThan(1);
    expect(surface.emissiveColor.g).toBeLessThan(.2);
    expect(mesh.getTotalVertices()).toBeGreaterThan(100);
    const [shot] = game.enemyShots;
    expect(mesh.position.y).toBe(shot.height);
    mesh.computeWorldMatrix(true);
    const tip = Vector3.TransformCoordinates(new Vector3(0, 0, 0.325), mesh.getWorldMatrix());
    expect(tip.x).toBeCloseTo(shot.position.x);
    expect(tip.z).toBeCloseTo(shot.position.z);
    game.advance(1, idle, () => false);
    hostile(game.enemyShots, 1);
    expect(mesh.isDisposed()).toBe(true);
  } finally {
    game.dispose();
    engine.dispose();
  }
});

test("the large cylindrical grenade gives way to a radius-sized burst and clears", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const shots = createProjectiles(grenadeLauncher, 64, testCover([{ x: 4, z: 0, width: .5, height: 2, depth: 2 }]));
    const sync = createProjectileView(scene);
    const explosions = createExplosionView(scene);
    const player = createPlayer({ x: 0, z: 0 });
    player.aim = { x: 1, z: 0 };
    shots.step(player, true, 1 / 60);
    sync(shots.active, 1);
    const shell = scene.getMeshByName("grenade")!;
    expect(shell.isPickable).toBe(false);
    shell.computeWorldMatrix(true);
    const bounds = shell.getBoundingInfo().boundingBox;
    expect(bounds.extendSizeWorld.x).toBeCloseTo(.25);
    expect(bounds.extendSizeWorld.y).toBeCloseTo(.12);
    for (let tick = 0; tick < 20; tick++) shots.step(player, false, 1 / 60);
    sync(shots.active, 1);
    expect(scene.meshes).toHaveLength(0);
    explosions.update(shots.bursts, .05, false);
    const ring = scene.getMeshByName("blast-ring")!;
    expect(ring.position.x).toBeCloseTo(3.75);
    expect(scene.meshes.every(m => !m.isPickable)).toBe(true);
    explosions.update([], .35, false);
    expect(ring.scaling.x).toBeCloseTo(2.5);
    explosions.update([], .1, false);
    expect(scene.meshes).toHaveLength(0);
    explosions.update(shots.bursts, .05, true);
    expect(scene.getMeshByName("blast-core")!.visibility).toBe(0);
    explosions.reset();
    expect(scene.meshes).toHaveLength(0);
  } finally {
    engine.dispose();
  }
});
