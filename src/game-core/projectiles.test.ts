import { testCover, testMovement } from "../physics/test-movement";
import { expect, test } from "vitest";
import { aimAt, createPlayer, createSimulation } from "./player";
import { assaultRifle, createProjectiles } from "./projectiles";

const dt = 1 / 60;

test("shots copy aim and spawn ahead, then move and expire independently", () => {
  const player = createPlayer({ x: 1, z: 2 });
  aimAt(player, { x: 4, z: 6 });
  const shots = createProjectiles({ ...assaultRifle, speed: 10, spawnOffset: 1 });
  shots.step(player, true, dt);
  const [shot] = shots.active;
  expect(shot.position).toEqual({ x: 1.6, z: 2.8 });
  expect(shot.velocity).toEqual({ x: 6, z: 8 });
  expect(shot.damage).toBe(25);
  player.position.x = 100;
  aimAt(player, { x: 0, z: 0 });
  shots.step(player, false, 0.5);
  expect(shot.position).toEqual({ x: 4.6, z: 6.8 });
  shots.step(player, false, 1 - dt);
  expect(shots.active.size).toBe(1);
  shots.step(player, false, dt);
  expect(shots.active.size).toBe(0);
});

test.each([30, 60, 144])("moving fire at %i fps respects cooldown, speed and release", fps => {
  const player = createPlayer({ x: 0, z: 0 });
  aimAt(player, { x: 1, z: 0 });
  const simulation = createSimulation(player, testMovement());
  const shots = createProjectiles();
  const movement = { up: 1, right: 1 };
  let ticks = 0;
  for (let frame = 0; frame < fps; frame++) {
    simulation.advance(1 / fps, movement, seconds => {
      shots.step(player, true, seconds);
      expect(shots.active.size).toBe(1 + Math.floor(ticks++ / 6));
    });
  }
  const [first, second] = shots.active;
  expect(first.position.x).toBeCloseTo(0.8 + 30 * 59 / 60);
  expect(second.position.z).toBeGreaterThan(first.position.z);
  simulation.advance(0.25, movement, seconds => shots.step(player, false, seconds));
  expect(shots.active.size).toBe(10);
});

test("cap blocks excess shots and expiry frees space", () => {
  const player = createPlayer({ x: 0, z: 0 });
  const shots = createProjectiles({ ...assaultRifle, roundsPerMinute: 300, lifetime: 0.6 }, 2);
  for (let tick = 0; tick < 36; tick++) {
    shots.step(player, true, dt);
    expect(shots.active.size).toBe(tick < 12 ? 1 : 2);
  }
  const [first] = shots.active;
  shots.step(player, true, dt);
  expect(shots.active.has(first)).toBe(false);
  expect(shots.active.size).toBe(2);
});

test("only successful shots consume rounds, including immediate impacts", () => {
  const player = createPlayer({ x: 0, z: 0 });
  const shots = createProjectiles(assaultRifle, 1);
  shots.step(player, true, dt);
  shots.step(player, true, dt);
  shots.step(player, true, 0.2);
  expect(shots.ammo.magazine).toBe(29);
  const wall = { x: 0, z: 0.5, width: 2, depth: 0.1, height: 1 };
  const blocked = createProjectiles(assaultRifle, 1, testCover([wall]));
  blocked.step(player, true, dt);
  expect(blocked.active.size).toBe(0);
  expect(blocked.ammo.magazine).toBe(29);
});

test("partial reloads conserve rounds and repeated requests cannot delay completion", () => {
  const player = createPlayer({ x: 0, z: 0 });
  const shots = createProjectiles();
  shots.step(player, false, dt, true);
  expect(shots.ammo.reloadRemaining).toBe(0);
  for (let i = 0; i < 5; i++) shots.step(player, true, 0.1);
  shots.step(player, false, dt, true);
  expect(shots.ammo.reloadRemaining).toBe(1.8);
  for (let i = 0; i < 107; i++) shots.step(player, true, dt, true);
  expect(shots.ammo.magazine).toBe(25);
  expect(shots.ammo.reserve).toBe(120);
  expect(shots.active.size).toBe(0);
  shots.step(player, false, dt);
  expect(shots.ammo).toEqual({ magazine: 30, reserve: 115, reloadRemaining: 0 });
});

test("empty trigger starts a timed reload using only the limited reserve", () => {
  const player = createPlayer({ x: 0, z: 0 });
  const shots = createProjectiles({
    ...assaultRifle, magazineCapacity: 2, initialReserve: 1, reloadSeconds: 0.5,
  });
  shots.step(player, true, dt);
  shots.step(player, true, 0.1);
  expect(shots.ammo.magazine).toBe(0);
  shots.step(player, true, dt);
  expect(shots.active.size).toBe(2);
  expect(shots.ammo.reloadRemaining).toBe(0.5);
  shots.step(player, false, 0.5);
  expect(shots.ammo).toEqual({ magazine: 1, reserve: 0, reloadRemaining: 0 });
  shots.step(player, false, dt, true);
  expect(shots.ammo.reloadRemaining).toBe(0);
});

test("held fire exhausts exactly 150 rounds and cannot generate more", () => {
  const player = createPlayer({ x: 0, z: 0 });
  const shots = createProjectiles();
  let fired = 0;
  for (let i = 0; i < 60 * 30; i++) {
    shots.step(player, true, dt);
    for (const shot of shots.active) if (shot.remaining === assaultRifle.lifetime) fired++;
    expect(shots.ammo.magazine + shots.ammo.reserve + fired).toBe(150);
  }
  expect(fired).toBe(150);
  expect(shots.active.size).toBe(0);
  expect(shots.ammo).toEqual({ magazine: 0, reserve: 0, reloadRemaining: 0 });
});
