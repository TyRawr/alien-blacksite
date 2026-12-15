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
