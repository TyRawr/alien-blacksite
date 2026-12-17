import { instantiateRoom } from "../game-core/room";
import RAPIER from "@dimforge/rapier3d-compat";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { roomSolids } from "../game-core/collision";
import { createEncounter } from "../game-core/encounter";
import { createFacility } from "../game-core/facility";
import { createPlayer } from "../game-core/player";
import { tickSeconds } from "../game-core/time";
import { checkFacility } from "../physics-probe/facility";
import { ready } from "../physics-probe/probe";
import { addRoomColliders, roomQueryGroups } from "./room-colliders";

let world: RAPIER.World;
beforeAll(async () => { await ready; });
beforeEach(() => {
  world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = tickSeconds;
});
afterEach(() => world.free());

function ray(x: number, z: number, y = 0.9) {
  return world.castRay(new RAPIER.Ray({ x: x - 1, y, z }, { x: 1, y: 0, z: 0 }),
    2, true, undefined, roomQueryGroups);
}

test.each([undefined, "entry", "combat", "final"])("static bounds match the %s layout", preview => {
  const rooms = createFacility(preview);
  const snapshot = structuredClone(rooms);
  const installed = rooms.map(room => addRoomColliders(world, room));
  world.step();
  expect(world.bodies.len()).toBe(0);
  for (const [i, room] of rooms.entries()) {
    const { floor, solids, gates, setLocked } = installed[i];
    expect(room.wallHeight).toBe(2.4);
    expect(floor.translation()).toMatchObject(room.origin);
    expect(floor.translation().y + floor.halfExtents()!.y).toBeCloseTo(0);
    expect(floor.halfExtents()!.x * 2).toBe(room.width);
    expect(floor.halfExtents()!.z * 2).toBe(room.depth);
    const blocks = roomSolids(room);
    expect(solids).toHaveLength(blocks.length);
    blocks.forEach(({ x, z, width, depth, height }, j) => {
      const center = solids[j].translation();
      const half = solids[j].halfExtents()!;
      expect(center.x).toBeCloseTo(x);
      expect(center.y).toBeCloseTo(height / 2);
      expect(center.z).toBeCloseTo(z);
      expect(half.x * 2).toBeCloseTo(width);
      expect(half.y * 2).toBeCloseTo(height);
      expect(half.z * 2).toBeCloseTo(depth);
    });
    if (preview) {
      expect(gates).toHaveLength(0);
      for (const { x, z } of room.sockets) {
        setLocked(false);
        expect(ray(x, z)).not.toBeNull();
        expect(ray(x, z, 2.3)).not.toBeNull();
        expect(ray(x, z, room.wallHeight + 0.1)).toBeNull();
      }
    }
  }
  expect(rooms).toEqual(snapshot);
});

test("floor support and capsule clearance across both seams follow same-tick gate changes", () => {
  const rooms = createFacility();
  const [entry, combat, final] = rooms.map(room => addRoomColliders(world, room));
  expect(entry.gates).toHaveLength(0);
  expect(combat.gates).toHaveLength(2);
  expect(final.gates).toHaveLength(1);
  world.step();
  const radius = createPlayer(rooms[0].playerSpawn).radius;
  const capsule = new RAPIER.Capsule(0.9 - radius, radius);
  for (const [x, z] of [[8, 0], [28, -4]]) {
    for (const dx of [-0.01, 0, 0.01]) {
      const down = new RAPIER.Ray({ x: x + dx, y: 1, z }, { x: 0, y: -1, z: 0 });
      expect(world.castRay(down, 2, true, undefined, roomQueryGroups)?.timeOfImpact).toBeCloseTo(1);
    }
    for (const sign of [-1, 1]) {
      const sweep = () => world.castShape({ x: x - sign, y: 0.91, z }, { x: 0, y: 0, z: 0, w: 1 },
        { x: sign, y: 0, z: 0 }, capsule, 0, 2, true, undefined, roomQueryGroups);
      expect(sweep()).toBeNull();
      combat.setLocked(true);
      expect(combat.gates).toContain(sweep()?.collider);
      expect(combat.gates).toContain(ray(x, z)?.collider);
      expect(combat.gates).toContain(ray(x, z, 2.3)?.collider);
      expect(ray(x, z, 2.5)).toBeNull();
      world.step();
      combat.setLocked(false);
      expect(sweep()).toBeNull();
      expect(ray(x, z)).toBeNull();
    }
  }
});

test("the encounter owns lockdown timing and restarting restores the open layout", () => {
  const rooms = createFacility();
  const game = createEncounter(rooms[0], () => {}, rooms.slice(1));
  const installed = rooms.map(room => addRoomColliders(world, room));
  world.step();
  const count = world.colliders.len();
  for (let i = 0; i < 3; i++) {
    for (const x of [8.4, 9]) {
      game.player.position = { x, z: 0 };
      game.advance(tickSeconds, { right: 0, up: 0 }, () => false);
      installed[1].setLocked(Boolean(game.barriers));
      expect(Boolean(ray(8, 0))).toBe(x === 9);
    }
    game.reset();
    installed.forEach(room => room.setLocked(false));
    expect(ray(8, 0)).toBeNull();
    expect(world.colliders.len()).toBe(count);
  }
});

test("rebuilding the facility leaves no stale gates or unrelated collider removals", () => {
  const unrelated = world.createCollider(RAPIER.ColliderDesc.ball(0.1));
  for (let i = 0; i < 3; i++) {
    const installed = createFacility().map(room => addRoomColliders(world, room));
    world.step();
    const [, combat, final] = installed;
    combat.setLocked(true);
    final.setLocked(true);
    combat.setLocked(false);
    expect(ray(8, 0)).toBeNull();
    expect(final.gates).toContain(ray(28, -4)?.collider);
    installed.forEach(room => room.dispose());
    expect(world.colliders.len()).toBe(1);
    expect(world.getCollider(unrelated.handle)).toBe(unrelated);
  }
  expect(Object.values(checkFacility()).every(Boolean)).toBe(true);
});

test.each([[8, 0], [28, -4]])("Rapier controller crosses the opening at (%i, %i) without a step up", (x, z) => {
  const rooms = createFacility();
  const installed = rooms.map(room => addRoomColliders(world, room));
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
    .setTranslation(x - 1, 0.91, z));
  const player = world.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.45), body);
  const controller = world.createCharacterController(0.01);
  world.step();
  const travel = (dx: number) => {
    controller.computeColliderMovement(player, { x: dx, y: 0, z: 0 }, undefined, roomQueryGroups);
    return controller.computedMovement();
  };
  installed[1].setLocked(true);
  expect(travel(2).x).toBeLessThan(0.6);
  installed[1].setLocked(false);
  for (const dx of [5 * tickSeconds, -8 * tickSeconds]) {
    const start = body.translation();
    const steps = Math.round(2 / Math.abs(dx));
    for (let i = 0; i < steps; i++) {
      const p = body.translation();
      const delta = travel(dx);
      expect(Math.abs(p.y + delta.y - 0.91)).toBeLessThan(0.001);
      body.setNextKinematicTranslation({ x: p.x + delta.x, y: p.y + delta.y, z: p.z + delta.z });
      world.step();
    }
    const end = body.translation();
    expect(end.x).toBeCloseTo(start.x + dx * steps);
    expect(end.y).toBeCloseTo(0.91);
    expect(end.z).toBeCloseTo(z);
  }
});

test("translated ramp, platform and stairs share Rapier support and cover geometry", () => {
  const room = instantiateRoom(createFacility("entry")[0], { x: 20, z: -10 });
  const installed = addRoomColliders(world, room);
  world.step();
  for (const [x, y] of [[0.5, 0.1875], [1.5, 0.5625], [3, 0.75], [4.8, 0.5], [5.4, 0.25]]) {
    const down = new RAPIER.Ray({ x: 20 + x, y: 2, z: -6 }, { x: 0, y: -1, z: 0 });
    const hit = world.castRay(down, 3, true, undefined, roomQueryGroups)!;
    expect(2 - hit.timeOfImpact).toBeCloseTo(y);
  }
  expect(ray(21, -6, 0.2)).not.toBeNull();
  expect(ray(21, -6, 0.9)).toBeNull();
  installed.dispose();
  expect(world.colliders.len()).toBe(0);
});
