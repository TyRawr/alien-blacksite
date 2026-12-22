import { rifleEncounter } from "./test-kit";
import { createFacility } from "./facility";
import { testMovement } from "../physics/test-movement";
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
  const game = rifleEncounter({ ...arena, enemySpawns: [{ x: -6, z: 0 }] }, no);
  aimAt(game.player, { x: 8, z: 0 });
  for (let i = 0; i < fps; i++) game.advance(1 / fps, east, yes);
  expect(game.player.position.x).toBeCloseTo(5);
  expect(game.previous.x).toBeCloseTo(5 - 5 * dt);
  expect([...game.enemies][0].position.x).toBeCloseTo(-2.5);
  expect(game.stats.elapsed).toBeCloseTo(1);
  expect(game.stats.shotsFired).toBe(10);
});

test("fractional ticks interpolate and reset discards remainder", () => {
  const sim = createSimulation(createPlayer(arena.playerSpawn), testMovement(arena));
  expect(sim.advance(dt / 2, east)).toBeCloseTo(0.5);
  expect(sim.advance(dt / 2, east)).toBeCloseTo(0);
  const game = createEncounter(arena, no);
  game.advance(dt / 2, east, yes);
  game.reset();
  game.advance(dt / 2, east, yes);
  expect(game.stats.elapsed).toBe(0);
});

test("dash leaves shots, cooldowns, projectile speed and reload unchanged", () => {
  const game = rifleEncounter(arena, no);
  aimAt(game.player, { x: 8, z: 0 });
  game.advance(dt, idle, yes);
  const [shot] = game.shots;
  game.setDash(true);
  game.advance(6 * dt, east, yes);
  expect(game.stats.shotsFired).toBe(2);
  expect(shot.position.x).toBeCloseTo(3.8);
  expect(shot.remaining).toBeCloseTo(1.4);
  game.advance(dt, east, no, yes);
  game.advance(0.8, east, no);
  expect(game.ammo.reloadRemaining).toBeCloseTo(1);
  game.setDash(false);
  game.advance(1, idle, no);
  expect(game.ammo.magazine).toBe(30);
});

test("dash can evade an attack without changing windup or recovery", () => {
  const game = createEncounter({ ...arena, enemySpawns: [{ x: -1, z: 0 }] }, no);
  const [enemy] = game.enemies;
  game.advance(dt, idle, no);
  game.setDash(true);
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

test("vault, lockdown and a jump over the opening shot agree across frame rates", () => {
  function play(fps: number) {
    const [entry, ...rooms] = createFacility();
    const game = createEncounter(entry, no, rooms);
    try {
      function run(seconds: number, movement: typeof idle, jump = false) {
        for (let i = 0; i < seconds * fps; i++) {
          game.advance(1 / fps, movement, no, no, () => {
            const pressed = jump;
            jump = false;
            return pressed;
          });
        }
      }
      const north = { right: 1, up: 1 };
      game.setDash(true);
      run(0.5, north);
      expect(game.player.position.z).toBeCloseTo(-2.602);
      run(0.5, north, true);
      expect(game.player.position.z).toBeGreaterThan(-1.1);
      expect(game.player.grounded).toBe(true);
      const vault = { position: { ...game.player.position }, energy: game.energy.current,
        dashes: game.stats.dashes };

      game.reset();
      game.player.position = { x: 9, z: 0 };
      // Allow the wave to materialize before the Spitter begins its windup.
      run(1 + 2 / 3, idle);
      expect(game.barriers).toHaveLength(2);
      expect(game.enemyShots.size).toBe(1);
      const shot = structuredClone([...game.enemyShots][0]);
      run(1, idle, true);
      expect(game.player.health).toBe(100);
      expect(game.energy.current).toBe(90);
      expect(game.enemyShots.size).toBe(0);
      return { vault, shot, player: game.player, stats: game.stats, wave: game.waveStatus };
    } finally {
      game.dispose();
    }
  }
  const baseline = play(60);
  expect(play(30)).toEqual(baseline);
  expect(play(144)).toEqual(baseline);
});
