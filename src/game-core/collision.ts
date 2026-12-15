import { perimeter, type Block, type Point, type Room } from "./room";

export function roomSolids(room: Room): readonly Block[] {
  return [...perimeter(room), ...room.obstacles];
}

export function canOccupy(point: Point, radius: number, solids: readonly Block[]) {
  return solids.every(block => {
    const dx = Math.max(0, Math.abs(point.x - block.x) - block.width / 2);
    const dz = Math.max(0, Math.abs(point.z - block.z) - block.depth / 2);
    return dx * dx + dz * dz >= radius * radius - 1e-10;
  });
}

// Planar visibility for route clearance and pickups. Combat uses Rapier.
export function segmentBlocked(start: Point, end: Point, solids: readonly Block[]) {
  for (const block of solids) {
    // Intersect the segment's parameter interval with each rectangle axis.
    let enter = 0;
    let exit = 1;
    for (const axis of ["x", "z"] as const) {
      const half = (axis === "x" ? block.width : block.depth) / 2;
      const offset = block[axis] - start[axis];
      const delta = end[axis] - start[axis];
      if (delta === 0) {
        if (Math.abs(offset) > half) exit = -1;
        continue;
      }
      const a = (offset - half) / delta;
      const b = (offset + half) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    }
    if (enter <= exit) return true;
  }
  return false;
}
