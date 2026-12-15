import { expect, test } from "vitest";
import { createEncounter } from "./encounter";
import { createSprint, sprintConfig } from "./energy";
import { damagePlayer } from "./player";
import { testRoom } from "./room";
import { tickSeconds as dt } from "./time";

const idle = { right: 0, up: 0 };
const east = { right: 1, up: -1 };
const west = { right: -1, up: 1 };
const no = () => false;
const arena = { ...testRoom, obstacles: [], enemySpawns: [], playerSpawn: { x: 0, z: 0 } };

test("idle Shift costs nothing, sprint lasts five seconds and needs a fresh press", () => {
  const game = createEncounter(arena, no);
  game.setSprint(true);
  game.advance(2, idle, no);
  expect(game.energy.current).toBe(100);
  expect(game.energy.active).toBe(false);
  for (const dir of [east, west, east, west, east]) game.advance(1, dir, no);
  expect(game.player.position.x).toBeCloseTo(8);
  expect(game.stats.sprintDuration).toBeCloseTo(5);
  expect(game.energy.current).toBe(0);
  expect(game.energy.active).toBe(false);
  game.advance(1.5, west, no);
  expect(game.energy.current).toBeCloseTo(0);
  game.advance(1, west, no);
  expect(game.energy.current).toBeCloseTo(15);
  game.setSprint(true);
  game.advance(dt, east, no);
  expect(game.energy.active).toBe(false);
  game.setSprint(false);
  game.setSprint(true);
  game.advance(dt, east, no);
  expect(game.energy.active).toBe(true);
});

test("minimum gates activation only and release restores walking", () => {
  const game = createEncounter(arena, no);
  game.energy.current = 9.99;
  game.setSprint(true);
  game.advance(dt, east, no);
  expect(game.energy.active).toBe(false);
  game.energy.current = 10;
  game.advance(2 * dt, east, no);
  expect(game.energy.current).toBeCloseTo(10 - 40 * dt);
  game.setSprint(false);
  expect(game.energy.active).toBe(false);
  game.advance(1, east, no);
  expect(game.player.position.x).toBeCloseTo(5 + 21 * dt);
  game.advance(10, idle, no);
  expect(game.energy.current).toBe(100);
});

test("sprint slides along thin cover and standing against it stops drain", () => {
  const wall = { x: 1, z: 0, width: 0.1, depth: 12, height: 1 };
  const game = createEncounter({ ...arena, obstacles: [wall] }, no);
  game.setSprint(true);
  game.advance(0.2, east, no);
  expect(game.player.position.x).toBeCloseTo(0.5);
  const remaining = game.energy.current;
  game.advance(0.2, east, no);
  expect(game.energy.current).toBe(remaining);
  expect(game.energy.active).toBe(false);
  game.advance(0.5, { right: 1, up: 0 }, no);
  expect(game.player.position.z).toBeCloseTo(4 / Math.SQRT2);
  expect(game.player.position.x).toBeCloseTo(0.5);
  expect(game.energy.current).toBeCloseTo(remaining - 10);
});

test("pause, defeat and restart clear sprint and freeze inactive resources", () => {
  const game = createEncounter(arena, no);
  game.setSprint(true);
  game.advance(1, east, no);
  game.setPaused(true);
  game.advance(10, idle, no);
  expect(game.energy.current).toBeCloseTo(80);
  expect(game.energy.held).toBe(false);
  game.setPaused(false);
  game.setSprint(true);
  game.advance(dt, west, no);
  damagePlayer(game.player, 100);
  game.advance(dt, idle, no);
  expect(game.energy.held).toBe(false);
  expect(game.energy.active).toBe(false);
  const frozen = { ...game.energy };
  game.advance(5, idle, no);
  expect(game.energy).toEqual(frozen);
  game.reset();
  expect(game.energy).toEqual(createSprint().energy);
});

test("all sprint defaults can be overridden", () => {
  const sprint = createSprint({ ...sprintConfig, maximum: 50, minimum: 5,
    drainPerSecond: 10, regenDelay: 1, regenPerSecond: 2, multiplier: 2 });
  sprint.setHeld(true);
  expect(sprint.multiplier).toBe(2);
  sprint.step(1, true);
  expect(sprint.energy.current).toBe(40);
  sprint.setHeld(false);
  sprint.step(2, false);
  expect(sprint.energy.current).toBe(42);
});
