import { rotate, rotations } from "../game-core/room";
import { expect, test } from "vitest";
import { createEncounter } from "../game-core/encounter";
import { createFacility } from "../game-core/facility";
import { tickSeconds } from "../game-core/time";

const no = () => false;
const idle = { right: 0, up: 0 };

test.for([1, -1, 1.6, -1.6])("traverse both approaches at speed factor %s", (factor, { onTestFinished }) => {
  const game = createEncounter(createFacility()[0], () => {});
  onTestFinished(game.dispose);
  const sign = Math.sign(factor);
  const start = sign > 0 ? -0.45 : 6.6;
  game.player.position = { x: start, z: 4 };
  game.setSprint(Math.abs(factor) > 1);
  let reached = false;
  for (let i = 0; i < 120; i++) {
    game.advance(tickSeconds, { right: sign, up: -sign }, no);
    const { x, y } = game.player.position;
    expect(y).toBeGreaterThanOrEqual(0);
    expect(game.player.lastGroundedY).toBe(y);
    expect(game.player.grounded, `at x=${x}`).toBe(true);
    if (Math.abs(x - 1) < 0.1) expect(y).toBeCloseTo(x * 0.375 + 0.031, 2);
    if (x > 2.5 && x < 4) expect(y).toBeCloseTo(0.75, 3);
    if (Math.abs(x - 3.25) < 0.1) reached = true;
    if (sign > 0 ? x > 6.3 : x < -0.35) break;
  }
  expect(reached).toBe(true);
  expect(game.player.position.y).toBe(0);
});

const north = { right: 1, up: 1 };
const south = { right: -1, up: -1 };

test("the platform side blocks walking, allows jump landing and supports a second jump", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], () => {});
  onTestFinished(game.dispose);
  const { player } = game;
  player.position = { x: 3.25, z: 2 };
  game.advance(0.4, north, no);
  expect(player.position.z).toBeCloseTo(2.35);
  expect(player.position.y).toBe(0);
  game.advance(tickSeconds, north, no, undefined, () => true);
  game.advance(0.5, north, no);
  expect(player.lastGroundedY).toBe(0);
  game.advance(2, idle, no);
  expect(player.position.z).toBeGreaterThan(3);
  expect(player.position.y).toBeCloseTo(0.75, 3);
  expect(player.grounded).toBe(true);
  game.advance(tickSeconds, idle, () => true, undefined, () => true);
  expect([...game.shots][0].height).toBeCloseTo(player.position.y! + 0.9);
  game.advance(0.5, idle, no);
  expect(player.position.y).toBeCloseTo(1.98, 1);
  expect(player.lastGroundedY).toBeCloseTo(0.75, 3);
  game.advance(0.6, idle, no);
  expect(player.position.y).toBeCloseTo(0.75, 3);
  for (let tick = 0; tick < 30; tick++) {
    const support = player.lastGroundedY;
    game.advance(tickSeconds, south, no);
    if (!player.grounded) expect(player.lastGroundedY).toBe(support);
  }
  expect(player.grounded).toBe(false);
  expect(player.position.y).toBeGreaterThan(0);
  game.advance(0.5, idle, no);
  expect(player.grounded).toBe(true);
  expect(player.lastGroundedY).toBe(0);
  expect(player.position.y).toBe(0);
});

test("stopping on the ramp holds height and allows a jump", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], () => {});
  onTestFinished(game.dispose);
  const { player } = game;
  player.position = { x: 0, z: 4, y: 1 };
  player.grounded = false;
  game.advance(0.2, { right: 1, up: -1 }, no);
  game.advance(1, idle, no);
  const landing = { ...player.position };
  expect(landing.y).toBeCloseTo(0.406, 2);
  game.advance(2, idle, no);
  expect(player.position.y).toBeCloseTo(landing.y!, 3);
  expect(player.grounded).toBe(true);
  game.advance(0.5, idle, no, undefined, () => true);
  expect(player.position.y).toBeCloseTo(landing.y! + 1.23, 1);
});

test("sprinting into a tall platform face stops draining Energy", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], () => {});
  onTestFinished(game.dispose);
  game.player.position = { x: 3.25, z: 2 };
  game.setSprint(true);
  game.advance(0.25, north, no);
  const duration = game.stats.sprintDuration;
  game.advance(1, north, no);
  expect(game.stats.sprintDuration).toBe(duration);
  expect(game.player.position.y).toBe(0);
});

test("a jump beside the high face cannot land in midair", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], () => {});
  onTestFinished(game.dispose);
  const { player } = game;
  player.position = { x: 3.25, z: 2 };
  game.advance(0.25, north, no);
  game.advance(tickSeconds, idle, no, undefined, () => true);
  for (let i = 0; i < 65; i++) {
    game.advance(tickSeconds, idle, no);
    if (player.grounded) expect(player.position.y).toBe(0);
  }
  expect(player.position.y).toBe(0);
});

test.for(rotations)("Entry ramp rises to the deck and descends via stairs at %i°", (rotation, { onTestFinished }) => {
  const game = createEncounter(createFacility("entry", rotation)[0], no);
  onTestFinished(game.dispose);
  game.player.position = rotate({ x: -0.45, z: 4 }, rotation);
  const { x, z } = rotate({ x: 1, z: 0 }, rotation);
  const forward = { right: x + z, up: z - x };
  game.advance(18 * tickSeconds, forward, no);
  const along = game.player.position.x * x + game.player.position.z * z;
  expect(along).toBeGreaterThan(0.8);
  expect(game.player.position.y).toBeCloseTo(along * 0.375 + 0.031, 2);
  game.advance(26 * tickSeconds, forward, no);
  expect(game.player.position.y).toBeCloseTo(0.75);
  game.advance(40 * tickSeconds, forward, no);
  expect(game.player.position.y).toBe(0);
  expect(game.player.grounded).toBe(true);
});

test("jump onto an Entry cabinet, jump again and walk off", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], () => {});
  onTestFinished(game.dispose);
  const { player } = game;
  player.position = { x: 2, z: -4 };
  game.advance(.3, north, no);
  expect(player.position.z).toBeCloseTo(-3.45);
  game.advance(tickSeconds, north, no, undefined, () => true);
  game.advance(.55, north, no);
  game.advance(1, idle, no);
  expect(player.grounded).toBe(true);
  expect(player.lastGroundedY).toBeCloseTo(.92);
  game.advance(tickSeconds, idle, no, undefined, () => true);
  game.advance(.45, idle, no);
  expect(player.position.y).toBeGreaterThan(2);
  game.advance(1, idle, no);
  expect(player.position.y).toBeCloseTo(.92);
  game.advance(.45, south, no);
  game.advance(1, idle, no);
  expect(player.grounded).toBe(true);
  expect(player.position.y).toBe(0);
});
