import { testMovement } from "../physics/test-movement";
import { expect, test } from "vitest";
import { aimAt, createPlayer, createSimulation, movePlayer } from "./player";
import { testRoom } from "./room";

test("player owns its spawn copy and stays still without input", () => {
  const player = createPlayer(testRoom.playerSpawn);
  expect(player.position).not.toBe(testRoom.playerSpawn);
  movePlayer(player, { right: 0, up: 0 }, 1, testMovement().movePlayer);
  expect(player.position).toEqual(testRoom.playerSpawn);
});

test.each([
  [0, 1, -1, 1], [0, -1, 1, -1], [-1, 0, -1, -1], [1, 0, 1, 1],
])("screen input (%i, %i) moves along the correct world diagonal", (right, up, x, z) => {
  const player = createPlayer({ x: 0, z: 0 });
  movePlayer(player, { right, up }, 0.5, testMovement().movePlayer);
  expect(player.position.x).toBeCloseTo(x * 2.5 / Math.SQRT2);
  expect(player.position.z).toBeCloseTo(z * 2.5 / Math.SQRT2);
});

test.each([30, 60, 90, 144])("fixed steps preserve speed at %i fps", fps => {
  for (const right of [0, 1]) {
    const player = createPlayer({ x: 0, z: 0 }, 7);
    const simulation = createSimulation(player, testMovement());
    for (let i = 0; i < fps; i++) simulation.advance(1 / fps, { right, up: 1 });
    expect(Math.hypot(player.position.x, player.position.z)).toBeCloseTo(7, 6);
  }
});

test("partial frames accumulate before updating the player", () => {
  const player = createPlayer({ x: 0, z: 0 });
  const simulation = createSimulation(player, testMovement());
  const input = { right: 1, up: 1 };
  expect(simulation.advance(1 / 120, input)).toBeCloseTo(0.5);
  expect(player.position.z).toBe(0);
  simulation.advance(1 / 120, input);
  expect(player.position.z).toBeCloseTo(5 / 60);
  expect(simulation.previous.z).toBe(0);
});

test("aim is normalized toward the target and independent of movement", () => {
  const player = createPlayer({ x: 2, z: 3 });
  aimAt(player, { x: -1, z: 7 });
  expect(player.aim).toEqual({ x: -0.6, z: 0.8 });
  movePlayer(player, { up: -1, right: 1 }, 1, testMovement().movePlayer);
  expect(player.aim).toEqual({ x: -0.6, z: 0.8 });
});

test("missing, near-zero and non-finite targets preserve the last aim", () => {
  const player = createPlayer({ x: 0, z: 0 });
  aimAt(player, { x: 3, z: 0 });
  for (const x of [0, 0.0001, Infinity, NaN]) {
    aimAt(player, { x, z: 0 });
    expect(player.aim).toEqual({ x: 1, z: 0 });
  }
  aimAt(player, undefined);
  expect(player.aim).toEqual({ x: 1, z: 0 });
});
