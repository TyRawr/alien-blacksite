import { expect, test } from "vitest";
import { createEncounter } from "./encounter";
import { aimAt, createPlayer, createSimulation } from "./player";
import { testRoom } from "./room";
import { tickSeconds as dt } from "./time";

const idle = { right: 0, up: 0 };
const east = { right: 1, up: -1 };
const no = () => false;
const yes = () => true;
const arena = { ...testRoom, obstacles: [], playerSpawn: { x: 0, z: 0 }, enemySpawns: [] };

test.each([30, 60, 120])("shared tick movement, pursuit and firing at %i fps", fps => {
  const game = createEncounter({ ...arena, enemySpawns: [{ x: -6, z: 0 }] }, no);
  aimAt(game.player, { x: 8, z: 0 });
  for (let i = 0; i < fps; i++) game.advance(1 / fps, east, yes);
  expect(game.player.position.x).toBeCloseTo(5);
  expect(game.previous.x).toBeCloseTo(5 - 5 * dt);
  expect([...game.enemies][0].position.x).toBeCloseTo(-2.5);
  expect(game.stats.elapsed).toBeCloseTo(1);
  expect(game.stats.shotsFired).toBe(10);
});

test("fractional ticks interpolate and reset discards remainder", () => {
  const sim = createSimulation(createPlayer(arena.playerSpawn));
  expect(sim.advance(dt / 2, east)).toBeCloseTo(0.5);
  expect(sim.advance(dt / 2, east)).toBeCloseTo(0);
  const game = createEncounter(arena, no);
  game.advance(dt / 2, east, yes);
  game.reset();
  game.advance(dt / 2, east, yes);
  expect(game.stats.elapsed).toBe(0);
});

test("sprint leaves shots, cooldowns, projectile speed and reload unchanged", () => {
  const game = createEncounter(arena, no);
  aimAt(game.player, { x: 8, z: 0 });
  game.advance(dt, idle, yes);
  const [shot] = game.shots;
  game.setSprint(true);
  game.advance(6 * dt, east, yes);
  expect(game.stats.shotsFired).toBe(2);
  expect(shot.position.x).toBeCloseTo(3.8);
  expect(shot.remaining).toBeCloseTo(1.4);
  game.advance(dt, east, no, yes);
  game.advance(0.8, east, no);
  expect(game.ammo.reloadRemaining).toBeCloseTo(1);
  game.setSprint(false);
  game.advance(1, idle, no);
  expect(game.ammo.magazine).toBe(30);
});

test("sprint can evade an attack without changing windup or recovery", () => {
  const game = createEncounter({ ...arena, enemySpawns: [{ x: -1, z: 0 }] }, no);
  const [enemy] = game.enemies;
  game.advance(dt, idle, no);
  game.setSprint(true);
  game.advance(23 * dt, east, no);
  expect(enemy.state).toBe("AttackWindup");
  game.advance(dt, east, no);
  expect(enemy.state).toBe("AttackRecovery");
  expect(game.player.health).toBe(100);
  game.advance(47 * dt, idle, no);
  expect(enemy.state).toBe("AttackRecovery");
  game.advance(dt, idle, no);
  expect(enemy.state).toBe("Pursue");
});
