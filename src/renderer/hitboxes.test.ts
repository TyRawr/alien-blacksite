import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { expect, test } from "vitest";
import { createEncounter } from "../game-core/encounter";
import { playerHeight } from "../game-core/player";
import { testRoom } from "../game-core/room";
import { createHitboxView } from "./hitboxes";

test("hitboxes match actor dimensions, interpolate movement and release removed enemies", () => {
  const engine = new NullEngine();
  const game = createEncounter(testRoom, () => {});
  try {
    const scene = new Scene(engine);
    const sync = createHitboxView(scene, [testRoom], game.player.radius);
    const center = new Vector3(2, 3, 4);
    const [enemy] = game.enemies;
    enemy.position.x = enemy.previous.x + 2;
    sync(game, center, .5);
    const player = scene.getMeshByName("hitbox-player")!;
    expect(player.position).toEqual(center);
    expect(player.getBoundingInfo().boundingBox.maximum.y).toBeCloseTo(playerHeight / 2);
    expect(scene.getMeshByName("hitbox-walls")!.isPickable).toBe(false);
    const mesh = scene.getMeshByName("hitbox-enemy")!;
    expect(mesh.position.x).toBeCloseTo(enemy.previous.x + 1);
    const bounds = mesh.getBoundingInfo().boundingBox;
    expect(bounds.maximum.x).toBeCloseTo(enemy.definition.radius);
    expect(bounds.maximum.y).toBeCloseTo(enemy.definition.height / 2);
    game.enemies.delete(enemy);
    sync(game, center, 1);
    expect(mesh.isDisposed()).toBe(true);
  } finally {
    game.dispose();
    engine.dispose();
  }
});

test("attack overlays follow swipe timing, strike height, flame ray endpoints and blast lifetime", () => {
  const engine = new NullEngine();
  const game = createEncounter(testRoom, () => {});
  try {
    const scene = new Scene(engine);
    const sync = createHitboxView(scene, [testRoom], game.player.radius);
    const frame = () => sync(game, Vector3.Zero(), 1, 1 / 60);
    const mesh = (name: string) => scene.getMeshByName("hitbox-" + name) as LinesMesh;
    const [enemy] = game.enemies;
    enemy.state = "AttackWindup";
    frame();
    expect(mesh("enemy").color.toHexString()).toBe("#FF00FF");
    const swipe = mesh("crawler-melee");
    expect(swipe.color.toHexString()).toBe("#FF2020");
    expect(swipe.alpha).toBeLessThan(1);
    expect(swipe.getBoundingInfo().boundingBox.maximum.x).toBeCloseTo(enemy.definition.attackRange);
    enemy.state = "AttackRecovery";
    enemy.attackRemaining = enemy.definition.recoverySeconds;
    frame();
    expect(swipe.alpha).toBe(1);
    enemy.attackRemaining -= .1;
    frame();
    expect(swipe.isEnabled()).toBe(false);

    game.advance(9 / 60, { right: 0, up: 0 }, () => false, undefined, undefined, () => true);
    frame();
    expect(mesh("melee").isEnabled()).toBe(true);
    expect(mesh("melee").scaling.x).toBe(game.meleeArc?.range);
    expect(mesh("melee").getBoundingInfo().boundingBox.maximum.y).toBeCloseTo(playerHeight);

    const point = { x: 0, y: 2, z: 0 };
    for (const x of [1, -1]) {
      game.flames.fire(point, point, { x, z: 0 }, undefined, 1, false);
      frame();
      const points = mesh("flame").getVerticesData("position")!;
      expect(points.length).toBe(game.flames.jet!.ends.length * 6);
      expect(points[3]).toBeCloseTo(game.flames.jet!.ends[0].x);
    }
    game.flames.step(1 / 60, false);
    game.bursts.push({ point, radius: 3 });
    frame();
    expect(mesh("flame").isEnabled()).toBe(false);
    expect(mesh("blast").getBoundingInfo().boundingBox.maximum.x).toBeCloseTo(3);
    game.bursts.length = 0;
    sync(game, Vector3.Zero(), 1, .2);
    expect(mesh("blast")).toBeNull();
  } finally {
    game.dispose();
    engine.dispose();
  }
});
