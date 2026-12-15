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

// Sweep each axis independently so unblocked motion continues along a wall.
export function slideCircle(point: Point, delta: Point, radius: number, solids: readonly Block[]) {
  for (const axis of ["x", "z"] as const) {
    const direction = Math.sign(delta[axis]);
    if (!direction) continue;
    let travel = Math.abs(delta[axis]);
    for (const block of solids) {
      const gap = axis === "x"
        ? Math.abs(point.z - block.z) - block.depth / 2
        : Math.abs(point.x - block.x) - block.width / 2;
      if (gap >= radius - 1e-10) continue;
      const center = (block[axis] - point[axis]) * direction;
      if (center <= 0) continue;
      // At a corner only a chord of the circle reaches the rectangle.
      const reach = Math.sqrt(radius ** 2 - Math.max(0, gap) ** 2);
      const half = (axis === "x" ? block.width : block.depth) / 2;
      travel = Math.min(travel, Math.max(0, center - half - reach));
    }
    point[axis] += direction * travel;
  }
}

export function firstHit(start: Point, end: Point, solids: readonly Block[]) {
  let nearest: { block: Block; fraction: number; point: Point } | undefined;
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
    if (enter > exit || (nearest && enter >= nearest.fraction)) continue;
    nearest = {
      block, fraction: enter,
      point: {
        x: start.x + enter * (end.x - start.x),
        z: start.z + enter * (end.z - start.z),
      },
    };
  }
  return nearest;
}

// Earliest segment fraction inside a circle, including overlapping starts.
export function circleEntry(start: Point, end: Point, center: Point, radius: number) {
  const x = start.x - center.x;
  const z = start.z - center.z;
  const c = x * x + z * z - radius * radius;
  if (c <= 0) return 0;
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const a = dx * dx + dz * dz;
  const b = x * dx + z * dz;
  const discriminant = b * b - a * c;
  if (b >= 0 || discriminant < 0) return;
  const fraction = (-b - Math.sqrt(discriminant)) / a;
  return fraction <= 1 ? fraction : undefined;
}
