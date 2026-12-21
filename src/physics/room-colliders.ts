import RAPIER from "@dimforge/rapier3d-compat";
import { roomSolids } from "../game-core/collision";
import { lockdownBlocks, rampVertices, type Block, type Room } from "../game-core/room";

// Pass this mask to every room query. Unfiltered Rapier queries include open gates.
export const roomQueryGroups = 0x0001_0001;
export const enemyQueryGroups = 0x0002_0002;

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
  const surfaces = (room.surfaces ?? []).map(surface => {
    if (surface.kind !== "ramp") return box(surface);
    const hull = RAPIER.ColliderDesc.convexHull(rampVertices(surface))!;
    return world.createCollider(hull.setTranslation(surface.x, 0, surface.z));
  });
  const walkable: RAPIER.Collider[] = [];
  const vaultable = new Set<number>();
  const solids = roomSolids(room).map(block => {
    const collider = box(block);
    if ("walkable" in block && block.walkable) walkable.push(collider);
    if ("vaultable" in block && block.vaultable) vaultable.add(collider.handle);
    return collider;
  });
  // Enemies stay inside their home room even when a player can cross.
  const thresholds = lockdownBlocks(room).map(block => box(block));
  const gates = room.encounter ? thresholds : [];

  // Keep gates in the broad phase. Toggling enabled state would require another step.
  function setLocked(locked: boolean) {
    const groups = enemyQueryGroups | (locked && room.encounter ? roomQueryGroups : 0);
    for (const gate of thresholds) gate.setCollisionGroups(groups);
  }
  setLocked(false);

  function dispose() {
    for (const collider of [floor, ...surfaces, ...solids, ...thresholds]) world.removeCollider(collider, false);
  }

  return { floor, surfaces, walkable, solids, vaultable, gates, setLocked, dispose };
}
