import { expect, test } from "vitest";
import { testMovement } from "../physics/test-movement";
import { createEnemies } from "./enemies";
import { createPlayer, createSimulation } from "./player";
import { assaultRifle, createProjectiles, grenadeLauncher } from "./projectiles";
import { testRoom } from "./room";
import { tickSeconds as dt } from "./time";
import { createEncounter } from "./encounter";
import { createMarket } from "./market";

const idle = { right: 0, up: 0 };
const no = () => false;

test.each([30, 60, 120])("four slow rounds with one impact each at %i fps", fps => {
  const movement = testMovement();
  const player = createPlayer({ x: 0, z: 0 });
  const sim = createSimulation(player, movement);
  const enemies = createEnemies([{ x: 3, z: 0 }]);
  const shots = createProjectiles(grenadeLauncher, 64, movement.castCover, enemies, Math.random, movement.moveEnemy);
  player.aim = { x: 1, z: 0 };
  const ticks: number[] = [];
  let tick = 0;
  for (let frame = 0; frame < fps * 4; frame++) {
    sim.advance(1 / fps, idle, seconds => {
      shots.step(player, true, seconds);
      if (shots.launches > ticks.length) {
        ticks.push(tick);
        expect([...shots.active][0].velocity.x).toBe(12);
      }
      tick++;
    });
  }
  expect(ticks).toEqual([0, 60, 120, 180]);
  expect(shots.bursts).toHaveLength(4);
  expect(shots.stats).toEqual({ shotsFired: 4, hits: 2 });
  expect(shots.ammo.magazine).toBe(0);
  expect(shots.ammo.reloadRemaining).toBeGreaterThan(0);
  for (let i = 0; i < 145; i++) shots.step(player, false, dt);
  expect(shots.ammo).toEqual({ magazine: 4, reserve: 116, reloadRemaining: 0 });
});

test("direct and radial damage persist after switching and knockback stops at cover", () => {
  const motion = testMovement({ ...testRoom, obstacles: [{ x: 3.8, z: 0, width: .2, depth: 1, height: 2 }] });
  const enemies = createEnemies([{ x: 3, z: 0 }, { x: 2.6, z: 1.65 }, { x: 2.6, z: -2.9 }, { x: 5, z: 0 }]);
  const [direct, middle, edge, behind] = enemies.active;
  direct.state = behind.state = "AttackWindup";
  middle.state = "AttackRecovery";
  direct.attackRemaining = middle.attackRemaining = behind.attackRemaining = .05;
  const shots = createProjectiles(grenadeLauncher, 64, motion.castCover, enemies, Math.random, motion.moveEnemy);
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  shots.step(player, true, dt);
  shots.equip(assaultRifle, 30);
  for (let tick = 0; tick < 60; tick++) shots.step(player, false, dt);
  expect(shots.bursts).toHaveLength(1);
  expect([direct.health, middle.health, edge.health, behind.health]).toEqual([20, 40, 60, 100]);
  expect(direct.position.x).toBeCloseTo(3.3, 2);
  expect(direct.attackRemaining).toBe(direct.definition.windupSeconds);
  expect(middle.attackRemaining).toBe(.05);
  expect(behind.attackRemaining).toBe(.05);
  expect(middle.position.z).toBeCloseTo(2.775);
  expect(edge.position.z).toBeCloseTo(-3.65);
  expect(player.health).toBe(100);
});

test("a floor shot detonates without a victim and the burst expires next frame", ({ onTestFinished }) => {
  const market = createMarket();
  market.bag.equipped.set(0, market.bag.make("grenadeLauncher"));
  const room = { ...testRoom, obstacles: [], enemySpawns: [], encounter: undefined, extraction: undefined,
    transition: { ...testRoom.playerSpawn, radius: 2 } };
  const game = createEncounter(room, no, [], undefined, undefined, undefined, undefined, market);
  onTestFinished(game.dispose);
  game.player.aim = { x: -1, z: 0 };
  game.player.shotTarget = { x: game.player.position.x - 3, z: game.player.position.z, y: 0 };
  game.advance(dt, idle, () => true);
  game.advance(.5, idle, no);
  expect(game.bursts).toHaveLength(1);
  expect(game.bursts[0].point.y).toBeCloseTo(0);
  expect(game.damageEvents).toHaveLength(0);
  game.advance(dt, idle, no);
  expect(game.bursts).toHaveLength(0);
  const next = createEncounter(room, no, [], undefined, undefined, game.transitionState()!);
  onTestFinished(next.dispose);
  expect(next.weapon.name).toBe("Grenade launcher");
  expect(next.ammo.magazine).toBe(3);
});

test("two impacts during one tick each resolve only once", () => {
  const motion = testMovement({ ...testRoom, obstacles: [{ x: 2, z: 0, width: .2, depth: 3, height: 2 }] });
  const enemies = createEnemies([{ x: 1, z: 1 }]);
  const shots = createProjectiles(grenadeLauncher, 64, motion.castCover, enemies, Math.random, motion.moveEnemy);
  const player = createPlayer({ x: 0, z: 0 });
  for (const z of [-.2, .2]) shots.active.add({
    previous: { x: 1.8, z }, position: { x: 1.8, z }, height: .6, remaining: 1,
    velocity: { x: 12, z: 0 }, explosion: grenadeLauncher.explosion, damage: 10,
  });
  shots.step(player, false, dt);
  expect(shots.bursts).toHaveLength(2);
  expect(shots.active.size).toBe(0);
  expect(shots.stats.hits).toBe(2);
  shots.step(player, false, dt);
  expect(shots.bursts).toHaveLength(2);
});

test.each([30, 60, 120])("a lob clears a cabinet and lands at the original cursor at %i FPS", fps => {
  const motion = testMovement({ ...testRoom, obstacles: [{ x: 3.2, z: 0, width: 2, depth: 4, height: .92 }] });
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  player.shotTarget = { x: 7.35, y: 0, z: .6 };
  const sim = createSimulation(player, motion);
  const shots = createProjectiles(grenadeLauncher, 64, motion.castCover);
  let peak = 0, fire = true;
  for (let i = 0; i < fps; i++) {
    sim.advance(1 / fps, idle, seconds => {
      shots.step(player, fire, seconds);
      fire = false;
      for (const shot of shots.active) peak = Math.max(peak, shot.height);
      player.shotTarget!.x = 1;
    });
  }
  expect(peak).toBeCloseTo(2.15, 2);
  expect(shots.bursts).toHaveLength(1);
  const { point } = shots.bursts[0];
  expect(point.x).toBeCloseTo(7.35);
  expect(point.y).toBeCloseTo(0);
  expect(point.z).toBeCloseTo(.6);
});

test("a wall taller than the arc intercepts the grenade before the cursor", () => {
  const motion = testMovement({ ...testRoom, obstacles: [{ x: 3, z: 0, width: .2, depth: 4, height: 2.4 }] });
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  player.shotTarget = { x: 7, y: 0, z: 0 };
  const shots = createProjectiles(grenadeLauncher, 64, motion.castCover);
  for (let i = 0; i < 60; i++) shots.step(player, i === 0, dt);
  expect(shots.bursts).toHaveLength(1);
  expect(shots.bursts[0].point.x).toBeCloseTo(2.9);
  expect(shots.bursts[0].point.y).toBeGreaterThan(1.8);
});

test("a short lob from raised ground lands on the selected tabletop", () => {
  const player = createPlayer({ x: 1, z: 0 });
  player.position.y = .75;
  player.shotOrigin = { x: 1.6, y: 2.45, z: 0 };
  player.shotTarget = { x: 1.9, y: .92, z: 0 };
  const shots = createProjectiles(grenadeLauncher);
  shots.step(player, true, dt);
  expect([...shots.active][0].velocity.y).toBeGreaterThan(0);
  for (let i = 0; i < 30; i++) shots.step(player, false, dt);
  expect(shots.bursts[0].point).toEqual(player.shotTarget);
});
