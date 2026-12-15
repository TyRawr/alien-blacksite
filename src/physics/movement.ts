import RAPIER from "@dimforge/rapier3d-compat";
import type { Enemy } from "../game-core/enemies";
import type { Point, Room } from "../game-core/room";
import { tickSeconds } from "../game-core/time";
import { ready } from "./ready";
import { addRoomColliders, enemyQueryGroups, roomQueryGroups } from "./room-colliders";

await ready;

export function createMovement(rooms: readonly Room[]) {
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  world.timestep = tickSeconds;
  const installed = new Map(rooms.map(room => [room, addRoomColliders(world, room)]));
  const locked = new Set<Room>();
  const controller = world.createCharacterController(0.002);
  // Only the simulation owns poses. Reuse non-blocking query shapes across actors.
  const shapes = new Map<string, RAPIER.Collider>();

  function move(position: Point, delta: Point, radius: number, height: number, groups: number) {
    const distance = Math.hypot(delta.x, delta.z);
    if (!distance) return;
    const key = radius + "/" + height;
    let shape = shapes.get(key);
    if (!shape) {
      const desc = RAPIER.ColliderDesc.capsule(height / 2 - radius, radius);
      shape = world.createCollider(desc.setCollisionGroups(0));
      shapes.set(key, shape);
    }
    // Flat movement clears the floor seams until vertical motion is enabled.
    shape.setTranslation({ ...position, y: height / 2 + 0.01 });
    controller.computeColliderMovement(shape, { ...delta, y: 0 }, undefined, groups);
    const resolved = controller.computedMovement();
    // A contact correction alone must not move the actor or consume Energy.
    if ((resolved.x * delta.x + resolved.z * delta.z) / distance <= 0.001) return;
    position.x += resolved.x;
    position.z += resolved.z;
  }

  return {
    step() { world.step(); },
    castCover(ray: RAPIER.Ray) {
      return world.castRay(ray, 1, true, undefined, roomQueryGroups)?.timeOfImpact;
    },
    movePlayer(position: Point, delta: Point, radius: number) {
      move(position, delta, radius, 1.8, roomQueryGroups);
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
