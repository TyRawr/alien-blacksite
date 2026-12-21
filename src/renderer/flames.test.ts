import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test } from "vitest";
import { createEnemies } from "../game-core/enemies";
import { createPlayer } from "../game-core/player";
import { createProjectiles, flamethrower } from "../game-core/projectiles";
import { tickSeconds } from "../game-core/time";
import { createFlameView } from "./flames";
import { createScene } from "./scene";

test("the stream leaves visible fire on the target, then all fire clears", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine);
  const update = createFlameView(scene);
  const enemies = createEnemies([{ x: 0, z: 3 }]);
  const shots = createProjectiles(flamethrower, 64, undefined, enemies);
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 0, z: 1 };
  function render() {
    update(shots.flames, tickSeconds, 1);
    scene.render();
    return scene.meshes.filter(m => m.name === "fire-wisp" && m.isEnabled() && m.isVisible);
  }
  shots.step(player, true, tickSeconds);
  const stream = render();
  expect(stream.length).toBeGreaterThan(8);
  expect(stream.every(part => !part.isPickable)).toBe(true);
  for (let i = 0; i < 24; i++) shots.step(player, false, tickSeconds);
  const burning = render();
  expect(burning.length).toBeGreaterThan(0);
  expect(burning.every(part => Math.abs(part.position.z - 3) < .5)).toBe(true);
  for (let i = 0; i < 96; i++) shots.step(player, false, tickSeconds);
  expect(render()).toHaveLength(0);
});

test("the jet expands in depth and length, then dissipates over 0.4 seconds", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine);
  const update = createFlameView(scene);
  const shots = createProjectiles(flamethrower);
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 0, z: 1 };
  function frame(ticks: number, firing: boolean) {
    for (let i = 0; i < ticks; i++) shots.step(player, firing, tickSeconds);
    update(shots.flames, ticks * tickSeconds, 1);
    scene.render();
    return scene.meshes.filter(m => m.name === "fire-wisp" && m.isEnabled());
  }
  const start = frame(1, true);
  expect(Math.max(...start.map(m => m.position.z))).toBeLessThan(2);
  const full = frame(18, true);
  expect(Math.max(...full.map(m => m.position.z))).toBeGreaterThan(6);
  expect(Math.max(...full.map(m => m.position.y))).toBeGreaterThan(1.6);
  expect(Math.min(...full.map(m => m.position.y))).toBeLessThan(.8);
  const fuel = shots.ammo.magazine;
  const tail = frame(12, false);
  expect(tail.length).toBeGreaterThan(0);
  expect(tail.length).toBeLessThan(full.length);
  expect(shots.flames.jet?.release).toBeCloseTo(.5);
  expect(frame(12, false)).toHaveLength(0);
  expect(shots.ammo.magazine).toBe(fuel);
});

test("turning bends the visual trail while the hit rays turn immediately", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine);
  const update = createFlameView(scene);
  const shots = createProjectiles(flamethrower);
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 0, z: 1 };
  function frame(firing = true) {
    shots.step(player, firing, tickSeconds);
    update(shots.flames, tickSeconds, 1);
    const wisps = scene.meshes.filter(m => m.name === "fire-wisp" && m.isEnabled());
    return Math.max(...wisps.map(m => m.position.z));
  }
  for (let i = 0; i < 24; i++) frame();
  player.aim = { x: 1, z: 0 };
  expect(frame()).toBeGreaterThan(5);
  expect(shots.flames.jet!.ends[4].x).toBeCloseTo(6.5);
  expect(shots.flames.jet!.ends[4].z).toBeCloseTo(0);
  for (let i = 0; i < 24; i++) frame();
  expect(frame()).toBeLessThan(2.2);
  player.aim = { x: 0, z: 1 };
  expect(frame(false)).toBeLessThan(2.2);
});

test("burn wisps swell at independent roots and renew without jitter between frames", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine);
  const update = createFlameView(scene);
  const enemies = createEnemies([{ x: 0, z: 0 }]);
  const [enemy] = enemies.active;
  const shots = createProjectiles(flamethrower, 64, undefined, enemies);
  shots.flames.burning.set(enemy, { stacks: 3, remaining: 2, next: .5 });
  function sample(dt: number) {
    update(shots.flames, dt, 1);
    return scene.meshes.filter(m => m.name === "fire-wisp" && m.isEnabled())
      .map(m => ({ angle: m.rotation.y, size: m.scaling.x }));
  }
  const initial = sample(.1);
  expect(sample(0)).toEqual(initial);
  const later = sample(.04);
  const changes = later.flatMap(wisp => {
    const before = initial.find(other => other.angle === wisp.angle);
    return before ? [wisp.size - before.size] : [];
  });
  expect(Math.min(...changes)).toBeLessThan(0);
  expect(Math.max(...changes)).toBeGreaterThan(0);
  const renewed = sample(.6);
  expect(renewed.every(wisp => !initial.some(old => old.angle === wisp.angle))).toBe(true);
});
