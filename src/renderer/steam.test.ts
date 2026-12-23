import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import { expect, test } from "vitest";
import { generateFloor } from "../expedition";
import { canOccupy } from "../game-core/collision";
import { createFacility } from "../game-core/facility";
import { createScene } from "./scene";

test("the entry grate releases rising particles that disperse and expire", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const [room, ...others] = createFacility();
  const { scene } = createScene(engine, room, others);
  scene.render();
  const steam = scene.particleSystems.find(s => s.emitter === scene.getMeshByName("ground")) as ParticleSystem;
  expect(steam.isStarted()).toBe(true);
  const center = steam.minEmitBox.add(steam.maxEmitBox).scale(.5);
  expect(canOccupy(center, .8, [...room.obstacles, ...room.surfaces ?? []])).toBe(true);
  for (let i = 0; i < 45; i++) steam.animate(true);
  expect(steam.getActiveCount()).toBeGreaterThan(0);
  expect(steam.particles.some(p => p.position.y > .4 && p.size > .5)).toBe(true);
  steam.stop();
  for (let i = 0; i < 100; i++) steam.animate(true);
  expect(steam.getActiveCount()).toBe(0);
  scene.dispose();
  expect(scene.particleSystems).toHaveLength(0);
});

test("undiscovered room floors keep their steam emitters disabled", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { rooms } = generateFloor(11, 0, 1);
  const { scene, updateSecrets } = createScene(engine, rooms[0], rooms.slice(1));
  const room = rooms.find(r => r.initialLoot)!;
  const floor = scene.meshes.filter(m => m.name === "ground")[rooms.indexOf(room)];
  expect(scene.particleSystems.some(s => s.emitter === floor)).toBe(true);
  expect(floor.isEnabled()).toBe(false);
  updateSecrets(room.playerSpawn, room);
  expect(floor.isEnabled()).toBe(true);
});
