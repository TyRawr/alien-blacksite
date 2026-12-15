import RAPIER from "@dimforge/rapier3d-compat";
import { roomSolids } from "../game-core/collision";
import { lockdownBlocks, type Block, type Room } from "../game-core/room";

// Pass this mask to every room query. Unfiltered Rapier queries include open gates.
export const roomQueryGroups = 0xffff_ffff;

/** Install one translated room in an initialized world. The caller owns stepping and world disposal. */
export function addRoomColliders(world: RAPIER.World, room: Room) {
  function box({ x, z, width, depth, height }: Block, base = 0) {
    const shape = RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2);
    return world.createCollider(shape.setTranslation(x, base + height / 2, z));
  }

  const thickness = 0.2;
  const floor = box({
    ...room.origin, width: room.width, depth: room.depth, height: thickness,
  }, -thickness);
  const solids = roomSolids(room).map(block => box(block));
  const gates = room.encounter ? lockdownBlocks(room).map(block => box(block)) : [];

  // Keep gates in the broad phase. Toggling enabled state would require another step.
  function setLocked(locked: boolean) {
    for (const gate of gates) gate.setCollisionGroups(locked ? roomQueryGroups : 0);
  }
  setLocked(false);

  function dispose() {
    for (const collider of [floor, ...solids, ...gates]) world.removeCollider(collider, false);
  }

  return { floor, solids, gates, setLocked, dispose };
}
