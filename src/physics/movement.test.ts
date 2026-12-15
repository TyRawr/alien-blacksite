import RAPIER from "@dimforge/rapier3d-compat";
import { expect, test, vi } from "vitest";
import { createEncounter } from "../game-core/encounter";
import { createEnemies } from "../game-core/enemies";
import { createFacility } from "../game-core/facility";
import { tickSeconds } from "../game-core/time";
import { createMovement } from "./movement";

const west = { right: -1, up: 1 };
const east = { right: 1, up: -1 };
const noFire = () => false;

test("only playing ticks step Rapier and sustained wall contact stops sprint cost", ({ onTestFinished }) => {
  const [entry, ...rest] = createFacility();
  const game = createEncounter(entry, () => {}, rest);
  const step = vi.spyOn(RAPIER.World.prototype, "step");
  onTestFinished(() => { step.mockRestore(); game.dispose(); });
  game.setSprint(true);
  game.advance(15 * tickSeconds, west, noFire);
  expect(step).toHaveBeenCalledTimes(15);
  expect(game.player.position.x).toBeCloseTo(-7.15);
  const stop = { ...game.player.position };
  const duration = game.stats.sprintDuration;
  game.advance(2, west, noFire);
  expect(game.stats.sprintDuration).toBe(duration);
  expect(game.player.position).toEqual(stop);
  game.advance(0.25, { right: -1, up: 0 }, noFire);
  expect(game.player.position.z).toBeLessThan(stop.z - 1);
  expect(game.player.position.x).toBeCloseTo(stop.x);
  game.setPaused(true);
  game.advance(2, west, noFire);
  expect(step).toHaveBeenCalledTimes(150);
});

test("lockdown stops retreat and a restart opens the same doorway", ({ onTestFinished }) => {
  const [entry, combat, final] = createFacility();
  const game = createEncounter(entry, () => {}, [combat, final]);
  onTestFinished(game.dispose);
  for (let run = 0; run < 2; run++) {
    game.player.position = { x: 7, z: 0 };
    game.setSprint(true);
    game.advance(0.3, east, noFire);
    expect(game.player.position.x).toBeCloseTo(9.4);
    expect(game.currentRoom).toBe(combat);
    expect(game.barriers).toHaveLength(2);
    game.advance(0.3, west, noFire);
    expect(game.player.position.x).toBeCloseTo(8.85);
    game.reset();
  }
});

test.for([[8, 0], [28, -4]])("diagonal crossings at %i,%i stay open only for the player", ([x, z], { onTestFinished }) => {
  const motion = createMovement(createFacility());
  onTestFinished(motion.dispose);
  const player = { x: x - 0.8, z: z - 0.4 };
  const enemies = createEnemies([{ x: x - 1, z }, { x: x + 1, z }]);
  const [left, right] = enemies.active;
  for (let i = 0; i < 600; i++) {
    motion.step();
    const dx = i % 40 < 20 ? 0.08 : -0.08;
    motion.movePlayer(player, { x: dx, z: dx / 2 }, 0.45);
    motion.moveEnemy(left, { x: 0.05, z: 0 });
    motion.moveEnemy(right, { x: -0.05, z: 0 });
    if (i % 20 === 19) {
      expect(player.x).toBeCloseTo(x + Math.sign(dx) * 0.8);
      expect(player.z).toBeCloseTo(z + Math.sign(dx) * 0.4);
    }
  }
  expect(left.position.x).toBeCloseTo(x - 0.8);
  expect(right.position.x).toBeCloseTo(x + 0.8);
});

const idle = { right: 0, up: 0 };
const jump = () => true;

test("jump rises once, lifts shots, lands and resets", ({ onTestFinished }) => {
  const [entry] = createFacility();
  const game = createEncounter(entry, () => {});
  onTestFinished(game.dispose);
  game.advance(0.5, idle, noFire, undefined, jump);
  expect(game.player.position.y).toBeCloseTo(1.23, 1);
  expect(game.player.grounded).toBe(false);
  expect(game.energy.current).toBe(90);
  game.advance(tickSeconds, idle, () => true);
  expect([...game.shots][0].height).toBeCloseTo(game.player.position.y! + 0.9);
  game.advance(0.6, idle, noFire);
  expect(game.player.grounded).toBe(true);
  expect(game.player.position.y).toBe(0);
  expect(game.player.verticalSpeed).toBe(0);
  game.advance(tickSeconds, idle, noFire, undefined, jump);
  expect(game.energy.current).toBe(80);
  game.reset();
  expect(game.player.grounded).toBe(true);
  expect(game.player.verticalSpeed).toBe(0);
  expect(game.energy.current).toBe(100);
});

test("low Energy rejects jumping and sprint cannot boost jump height", ({ onTestFinished }) => {
  const [entry] = createFacility();
  const game = createEncounter(entry, () => {});
  onTestFinished(game.dispose);
  game.energy.current = 9;
  game.advance(tickSeconds, idle, noFire, undefined, jump);
  expect(game.player.grounded).toBe(true);
  expect(game.energy.current).toBeGreaterThanOrEqual(9);
  game.energy.current = 100;
  game.setSprint(true);
  const start = game.player.position.x;
  game.advance(0.5, east, noFire, undefined, jump);
  expect(game.player.position.x).toBeCloseTo(start + 4);
  expect(game.player.position.y).toBeCloseTo(1.23, 1);
  expect(game.energy.current).toBeCloseTo(80);
});

test("airborne movement cannot cross outer walls or locked gates", ({ onTestFinished }) => {
  const [entry, combat, final] = createFacility();
  const game = createEncounter(entry, () => {}, [combat, final]);
  onTestFinished(game.dispose);
  for (const x of [-7, 9]) {
    game.player.position = { x, z: 0 };
    game.advance(tickSeconds, idle, noFire);
    if (x > 0) expect(game.barriers).toHaveLength(2);
    game.advance(0.5, west, noFire, undefined, jump);
    expect(game.player.position.y).toBeGreaterThan(1.2);
    game.advance(0.6, west, noFire);
    expect(game.player.position.x).toBeCloseTo(x < 0 ? -7.15 : 8.85);
    expect(game.player.grounded).toBe(true);
  }
});

test("a low ceiling stops ascent before the player falls back", ({ onTestFinished }) => {
  const [entry] = createFacility();
  const game = createEncounter(entry, () => {});
  const step = vi.spyOn(RAPIER.World.prototype, "step");
  onTestFinished(() => { step.mockRestore(); game.dispose(); });
  game.advance(tickSeconds, idle, noFire);
  const { x, z } = game.player.position;
  const world = step.mock.contexts[0] as RAPIER.World;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(2, 0.1, 2).setTranslation(x, 2.3, z),
  );
  game.advance(6 * tickSeconds, idle, noFire, undefined, jump);
  expect(game.player.position.y).toBeCloseTo(0.4, 1);
  expect(game.player.verticalSpeed).toBe(0);
  expect(game.player.grounded).toBe(false);
  game.advance(0.4, idle, noFire);
  expect(game.player.grounded).toBe(true);
});

test("landing on an open floor seam stays grounded across ticks", ({ onTestFinished }) => {
  const [entry, combat] = createFacility();
  const motion = createMovement([entry, combat]);
  onTestFinished(motion.dispose);
  const position = { x: 8, y: 0.05, z: 0 };
  for (let i = 0; i < 10; i++) {
    motion.step();
    expect(motion.moveVertical(position, 0.45, -0.08).grounded).toBe(true);
    expect(position.y).toBe(0);
  }
});

test("jumping against a wall or locked gate follows the free jump on every tick", ({ onTestFinished }) => {
  const [entry, combat, final] = createFacility();
  const games = [-5, -7, 9].map(x => {
    const game = createEncounter(entry, () => {}, [combat, final]);
    onTestFinished(game.dispose);
    game.player.position = { x, z: 0 };
    game.advance(0.1, x === -5 ? idle : west, noFire);
    return game;
  });
  const [open, wall, gate] = games;
  expect(gate.barriers).toHaveLength(2);
  for (let tick = 0; tick < 65; tick++) {
    for (const game of games) {
      game.advance(tickSeconds, game === open ? idle : west, noFire, undefined, tick === 0 ? jump : undefined);
    }
    for (const game of [wall, gate]) {
      expect(game.player.position.y, `tick ${tick} at x=${game.player.position.x}`)
        .toBeCloseTo(open.player.position.y!, 4);
      expect(game.player.grounded).toBe(open.player.grounded);
    }
  }
});
