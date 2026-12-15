import RAPIER from "@dimforge/rapier3d-compat";
import { planVault } from "./vault";
import { addRoomColliders } from "./room-colliders";
import { createMovement } from "./movement";
import { expect, test } from "vitest";
import { createEncounter } from "../game-core/encounter";
import { createFacility } from "../game-core/facility";
import { tickSeconds } from "../game-core/time";

const north = { right: 1, up: 1 };
const idle = { right: 0, up: 0 };
const no = () => false;
const press = () => true;

test.for([-2.602, -3, -1.198])("vault from z=%s follows 27 ticks and spends once", (z, { onTestFinished }) => {
  const game = createEncounter(createFacility()[0], no);
  onTestFinished(game.dispose);
  const sign = z < -1.9 ? 1 : -1;
  const { player } = game;
  player.position = { x: -4.9, z };
  game.setSprint(true);
  game.advance(tickSeconds, { right: sign, up: sign }, no, no, press);
  expect(game.energy.current).toBe(85);
  for (let i = 1; i < 27; i++) {
    const before = { ...player.position };
    expect(player.grounded).toBe(false);
    expect(player.lastGroundedY).toBe(0);
    game.advance(tickSeconds, north, () => i === 13, no, press);
    if (i === 13) expect([...game.shots][0].height).toBeCloseTo(player.position.y! + 0.9);
    expect(Math.abs(player.position.z - before.z)).toBeLessThan(0.25);
    if (Math.abs(player.position.z + 1.9) < 0.25) expect(player.position.y).toBeGreaterThan(1);
  }
  expect(player.position.z).toBeCloseTo(-1.9 + sign * 0.85);
  expect(player.position.y).toBe(0);
  expect(player.grounded).toBe(true);
  expect(game.energy.current).toBe(85);
  expect(game.stats.sprintDuration).toBe(0);
});

test("from spawn, approach with W+D, pause during the vault and restart cleanly", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], no);
  onTestFinished(game.dispose);
  game.advance(0.4, north, no);
  expect(game.player.position.z).toBeCloseTo(-2.602);
  game.advance(0.2, north, no, no, press);
  expect(game.energy.current).toBe(85);
  const pose = { ...game.player.position };
  game.setPaused(true);
  game.advance(1, idle, no);
  expect(game.player.position).toEqual(pose);
  game.setPaused(false);
  game.advance(0.25, idle, no);
  expect(game.player.position.z).toBeCloseTo(-1.05);
  game.advance(0.1, { right: -1, up: -1 }, no, no, press);
  expect(game.energy.current).toBe(70);
  game.reset();
  game.advance(0.5, idle, no);
  expect(game.player.position.z).toBe(-4);
  expect(game.energy.current).toBe(100);
});

test("stationary Space jumps and a valid but unaffordable vault stays grounded", ({ onTestFinished }) => {
  const game = createEncounter(createFacility()[0], no);
  onTestFinished(game.dispose);
  game.player.position = { x: -5.2, z: -2.603 };
  game.energy.current = 14;
  game.advance(tickSeconds, north, no, no, press);
  expect(game.player.grounded).toBe(true);
  expect(game.energy.current).toBeGreaterThanOrEqual(14);
  game.energy.current = 10;
  game.advance(tickSeconds, idle, no, no, press);
  expect(game.player.grounded).toBe(false);
  expect(game.energy.current).toBe(0);
});

const rail = { x: 0, z: 0, width: 0.5, depth: 3, height: 1, vaultable: true };
const start = { x: -0.8, z: 0 };
const east = { x: 1, z: 0 };

test("only marked, narrow low cover is eligible", ({ onTestFinished }) => {
  for (const [patch, allowed] of [
    [{ height: 1.2 }, true], [{ height: 1.21 }, false], [{ height: 0.2 }, false],
    [{ vaultable: false }, false], [{ width: 1.1 }, false],
  ] as const) {
    const obstacle = { ...rail, ...patch };
    const motion = createMovement([{ ...createFacility()[0], obstacles: [obstacle] }]);
    onTestFinished(motion.dispose);
    motion.step();
    expect(!!motion.planVault({ x: -obstacle.width / 2 - 0.55, z: 0 }, east, 0.45)).toBe(allowed);
  }
});

test.for(["ceiling", "landing", "missing floor"])("rejects %s without clearance or support", (issue, { onTestFinished }) => {
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  onTestFinished(() => world.free());
  const { floor, vaultable } = addRoomColliders(world, { ...createFacility()[0], obstacles: [rail] });
  world.step();
  const plan = () => planVault(world, vaultable, start, east, 0.45);
  expect(plan()).toHaveLength(27);
  if (issue === "missing floor") world.removeCollider(floor, false);
  else if (issue === "ceiling") world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.1, 1).setTranslation(0, 2.7, 0));
  else world.createCollider(RAPIER.ColliderDesc.cuboid(0.2, 0.8, 1).setTranslation(1.25, 0.8, 0));
  world.step();
  expect(plan()).toBeUndefined();
});

test("vault paths cannot cross the perimeter or an open or locked threshold", ({ onTestFinished }) => {
  const [entry, combat] = createFacility();
  const motion = createMovement([{ ...entry, obstacles: [{ ...rail, x: 7 }, { ...rail, x: 7, z: -4 }] }, combat]);
  onTestFinished(motion.dispose);
  motion.step();
  for (const locked of [false, true]) {
    motion.setLocked(combat, locked);
    for (const z of [0, -4]) expect(motion.planVault({ x: 6.2, z }, east, 0.45)).toBeUndefined();
  }
});
