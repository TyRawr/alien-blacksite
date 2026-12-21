import { expect, test, onTestFinished } from "vitest";
import { createEncounter } from "./encounter";
import { createDash } from "./energy";
import { damagePlayer } from "./player";
import { testRoom, type Block } from "./room";
import { tickSeconds as dt } from "./time";

const idle = { right: 0, up: 0 };
const east = { right: 1, up: -1 };
const west = { right: -1, up: 1 };
const no = () => false;

function setup(obstacles: Block[] = []) {
  const game = createEncounter({ ...testRoom, obstacles, enemySpawns: [], playerSpawn: { x: 0, z: 0 } }, no);
  onTestFinished(game.dispose);
  return game;
}

test.each([30, 60, 120])("idle Shift dashes once along facing at %i FPS", fps => {
  const game = setup();
  game.player.aim = { x: 0, z: -1 };
  game.setDash(true);
  for (let i = 0; i < fps; i++) game.advance(1 / fps, idle, no);
  expect(game.player.position.z).toBeCloseTo(-3);
  expect(game.stats.dashes).toBe(1);
  expect(game.energy.current).toBe(75);
  expect(game.energy.active).toBe(false);
  game.advance(.7, idle, no);
  expect(game.energy.current).toBeCloseTo(75);
  game.advance(1, idle, no);
  expect(game.energy.current).toBeCloseTo(90);
  game.setDash(true);
  game.advance(dt, idle, no);
  expect(game.stats.dashes).toBe(1);
});

test("a short tap locks normalized movement over facing and cannot stack", () => {
  const game = setup();
  game.player.aim = { x: -1, z: 0 };
  game.setDash(true);
  game.setDash(false);
  game.advance(dt, east, no);
  expect(game.energy.active).toBe(true);
  game.setDash(true);
  game.advance(11 * dt, west, no);
  expect(game.player.position.x).toBeCloseTo(3);
  expect(game.player.position.z).toBeCloseTo(0);
  game.advance(dt, west, no);
  expect(game.player.position.x).toBeCloseTo(3 - 5 * dt);
  expect(game.energy.current).toBe(75);
  expect(game.stats.dashes).toBe(1);
});

test("an unaffordable press is discarded and exactly 25 Energy suffices", () => {
  const game = setup();
  game.energy.current = 24.99;
  game.setDash(true);
  game.advance(.5, idle, no);
  expect(game.stats.dashes).toBe(0);
  game.setDash(false);
  game.energy.current = 25;
  game.setDash(true);
  game.advance(.2, { right: 1, up: 0 }, no);
  expect(game.energy.current).toBe(0);
  expect(game.player.position.x).toBeCloseTo(3 / Math.SQRT2);
  expect(game.player.position.z).toBeCloseTo(3 / Math.SQRT2);
});

test("a thin wall stops a dash, a blocked start is free and sliding still works", () => {
  const game = setup([{ x: 1, z: 0, width: .1, depth: 12, height: 1 }]);
  for (let i = 0; i < 2; i++) {
    game.setDash(true);
    game.advance(.2, east, no);
    game.setDash(false);
    expect(game.player.position.x).toBeCloseTo(.5);
    expect(game.player.invulnerable).toBe(false);
    expect(game.energy.current).toBe(75);
    expect(game.energy.active).toBe(false);
  }
  game.setDash(true);
  game.advance(.2, { right: 1, up: 0 }, no);
  expect(game.player.position.z).toBeCloseTo(3 / Math.SQRT2);
  expect(game.energy.current).toBe(50);
});

test("pause, defeat and restart cancel pending and active dashes", () => {
  const game = setup();
  game.setDash(true);
  game.advance(dt, east, no);
  game.setPaused(true);
  expect(game.player.invulnerable).toBe(false);
  game.advance(10, idle, no);
  expect(game.energy.current).toBe(75);
  expect(game.energy.held).toBe(false);
  expect(game.energy.active).toBe(false);
  game.setPaused(false);
  game.advance(dt, idle, no);
  expect(game.player.position.x).toBeCloseTo(.25);
  game.setDash(true);
  game.advance(dt, west, no);
  damagePlayer(game.player, 100);
  expect(game.player.health).toBe(100);
  game.advance(11 * dt, idle, no);
  damagePlayer(game.player, 100);
  game.advance(dt, idle, no);
  expect(game.energy.active).toBe(false);
  const frozen = { ...game.energy };
  game.advance(5, idle, no);
  expect(game.energy).toEqual(frozen);
  game.reset();
  expect(game.energy).toEqual(createDash().energy);
});

test("dash lets shots pass on all 12 ticks and a new shot hits on the next tick", () => {
  const game = setup();
  game.setDash(true);
  for (let tick = 1; tick <= 13; tick++) {
    const position = { ...game.player.position };
    game.enemyShots.add({
      position, previous: { ...position }, height: .9, velocity: { x: -5, z: 0 },
      remaining: 1, damage: 10,
    });
    game.advance(dt, east, no);
    expect(game.enemyShots.size).toBe(Math.min(tick, 12));
    expect(game.player.health).toBe(tick <= 12 ? 100 : 90);
    expect(game.stats.damageTaken).toBe(tick <= 12 ? 0 : 10);
  }
});

test("a dash passes through two attacking enemies without stopping or pushing them", () => {
  const enemySpawns = [{ x: 1, z: 0 }, { x: 2, z: 0 }];
  const game = createEncounter({
    ...testRoom, obstacles: [], enemySpawns, playerSpawn: { x: 0, z: 0 },
  }, no);
  onTestFinished(game.dispose);
  expect(game.enemies.size).toBe(2);
  for (const enemy of game.enemies) {
    enemy.state = "AttackWindup";
    // Each swipe lands exactly as the player crosses the attacker's center.
    enemy.attackRemaining = enemy.position.x * 4 * dt;
  }
  game.setDash(true);
  for (let tick = 1; tick <= 12; tick++) {
    game.advance(dt, east, no);
    expect(game.player.position.x).toBeCloseTo(tick * .25);
    expect(game.player.position.z).toBeCloseTo(0);
  }
  expect(game.player.health).toBe(100);
  expect(game.energy.current).toBe(75);
  expect([...game.enemies].map(enemy => enemy.position.x)).toEqual([1, 2]);
  for (const enemy of game.enemies) {
    expect(enemy.position.z).toBe(0);
    expect(enemy.state).toBe("AttackRecovery");
  }
});
