import RAPIER from "@dimforge/rapier3d-compat";
import type { Enemy } from "../game-core/enemies";
import { playerHeight } from "../game-core/player";
import { stepHeight, type ActorPosition, type Point, type Room } from "../game-core/room";
import { tickSeconds } from "../game-core/time";
import { planVault } from "./vault";
import { ready } from "./ready";
import { addRoomColliders, enemyQueryGroups, roomQueryGroups } from "./room-colliders";

await ready;

export function createMovement(rooms: readonly Room[]) {
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  world.timestep = tickSeconds;
  const installed = new Map(rooms.map(room => [room, addRoomColliders(world, room)]));
  const vaultable = new Set([...installed.values()].flatMap(r => [...r.vaultable]));
  // The facility's walls, non-walkable cover and gates constrain XZ only. Contact
  // with their upper edges can otherwise register as a landing mid-jump.
  const lateral = new Set<number>();
  const terrain = new Set<number>();
  for (const { solids, gates, surfaces, walkable } of installed.values()) {
    for (const collider of [...surfaces, ...walkable]) terrain.add(collider.handle);
    for (const collider of [...solids, ...gates]) {
      if (!terrain.has(collider.handle)) lateral.add(collider.handle);
    }
  }
  const verticalFilter = (collider: RAPIER.Collider) => !lateral.has(collider.handle);
  const terrainOnly = (c: RAPIER.Collider) => terrain.has(c.handle);
  const footprintOnly = (c: RAPIER.Collider) => !terrain.has(c.handle);
  const clearance = 0.002;
  const climb = world.createCharacterController(clearance);
  const vertical = world.createCharacterController(clearance);
  vertical.setSlideEnabled(false);
  const locked = new Set<Room>();
  const controller = world.createCharacterController(clearance);
  // Only the simulation owns poses. Reuse non-blocking query shapes across actors.
  const shapes = new Map<string, RAPIER.Collider>();

  function capsule(radius: number, height: number) {
    const key = radius + "/" + height;
    let shape = shapes.get(key);
    if (!shape) {
      const desc = RAPIER.ColliderDesc.capsule(height / 2 - radius, radius);
      shape = world.createCollider(desc.setCollisionGroups(0));
      shapes.set(key, shape);
    }
    return shape;
  }

  function move(position: ActorPosition, delta: Point, radius: number, height: number,
    groups: number, grounded = false) {
    const distance = Math.hypot(delta.x, delta.z);
    if (!distance) return;
    const player = groups === roomQueryGroups;
    // Keep the footprint inside authored walls and gates even above their tops.
    const shape = capsule(radius, height);
    const { x, z, y = 0 } = position;
    shape.setTranslation({ x, z, y: height / 2 + 0.01 });
    controller.computeColliderMovement(shape, { ...delta, y: 0 }, undefined, groups,
      player ? footprintOnly : undefined);
    let resolved = controller.computedMovement();
    if (player && terrain.size) {
      // Sweep the allowed horizontal displacement at actual capsule height.
      shape.setTranslation({ x, z, y: y + height / 2 + clearance });
      if (grounded) climb.enableAutostep(stepHeight, 0.15, false);
      else climb.disableAutostep();
      climb.computeColliderMovement(shape, { x: resolved.x, z: resolved.z, y: 0 },
        undefined, groups, terrainOnly);
      resolved = climb.computedMovement();
    }
    // A contact correction alone must not move the actor or consume Energy.
    if ((resolved.x * delta.x + resolved.z * delta.z) / distance <= 0.001) return;
    position.x += resolved.x;
    position.z += resolved.z;
    if (player && terrain.size) position.y = y + resolved.y;
  }

  return {
    step() { world.step(); },
    planVault(start: ActorPosition, direction: Point, radius: number) {
      return planVault(world, vaultable, start, direction, radius);
    },
    castCover(ray: RAPIER.Ray) {
      return world.castRay(ray, 1, true, undefined, roomQueryGroups)?.timeOfImpact;
    },
    movePlayer(position: ActorPosition, delta: Point, radius: number, grounded = true) {
      move(position, delta, radius, playerHeight, roomQueryGroups, grounded);
    },
    moveVertical(position: ActorPosition, radius: number, dy: number, wasGrounded = false) {
      const shape = capsule(radius, playerHeight);
      const y = position.y ?? 0;
      shape.setTranslation({ x: position.x, z: position.z, y: y + playerHeight / 2 + clearance });
      // Probe down a short distance to follow descending slopes. A missed
      // probe must only apply the requested gravity displacement at ledges.
      const descent = wasGrounded && dy < 0 && y > 0 ? Math.min(dy, -0.16) : dy;
      vertical.computeColliderMovement(shape, { x: 0, y: descent, z: 0 }, undefined, roomQueryGroups, verticalFilter);
      const moved = vertical.computedMovement().y;
      // An edge can report proximity without arresting the downward sweep.
      const grounded = dy < 0 && moved > descent + 1e-6 && vertical.computedGrounded();
      const nextY = y + (!grounded && dy < 0 ? Math.max(dy, moved) : moved);
      position.y = nextY < 0.001 ? 0 : nextY;
      return { grounded, ceiling: dy > 0 && moved < dy - 1e-5 };
    },
    moveEnemy({ position, definition }: Enemy, delta: Point) {
      move(position, delta, definition.radius, definition.height, enemyQueryGroups);
    },
    setLocked(room: Room, value: boolean) {
      if (locked.has(room) === value) return;
      installed.get(room)!.setLocked(value);
      if (value) locked.add(room);
      else locked.delete(room);
    },
    dispose() { world.free(); },
  };
}
