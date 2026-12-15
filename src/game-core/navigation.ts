import { canOccupy, segmentBlocked } from "./collision";
import type { Block, Point, Room } from "./room";

const spacing = 0.5;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

function touchesCorner(a: Point, b: Point, corner: Point, radius: number) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const x = corner.x - a.x;
  const z = corner.z - a.z;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, (x * dx + z * dz) / lengthSquared)) : 0;
  return (x - t * dx) ** 2 + (z - t * dz) ** 2 <= radius * radius;
}

export function createClearanceCheck(solids: readonly Block[], radius: number) {
  // Sweeping a circle against a rectangle gives two strips and rounded corners.
  const clearance = radius - 1e-7; // Allow tangential travel along a wall.
  const strips = solids.flatMap(b => [
    { ...b, width: b.width + 2 * clearance },
    { ...b, depth: b.depth + 2 * clearance },
  ]);
  const corners = solids.flatMap(b => [-1, 1].flatMap(i => [-1, 1].map(j => ({
    x: b.x + i * b.width / 2, z: b.z + j * b.depth / 2,
  }))));
  function clear(a: Point, b: Point) {
    return !segmentBlocked(a, b, strips) &&
      corners.every(c => !touchesCorner(a, b, c, clearance));
  }

  return clear;
}

export function createNavigation(room: Room, solids: readonly Block[], radius: number) {
  const clear = createClearanceCheck(solids, radius);
  interface Cell extends Point { neighbors: Cell[] }
  const cells: Cell[] = [];
  const columns = Math.floor(room.width / spacing);
  const grid = new Map<number, Cell>();
  for (let row = 0; row < Math.floor(room.depth / spacing); row++) {
    for (let col = 0; col < columns; col++) {
      const cell: Cell = {
        x: room.origin.x + (col + 0.5) * spacing - room.width / 2,
        z: room.origin.z + (row + 0.5) * spacing - room.depth / 2,
        neighbors: [],
      };
      if (!canOccupy(cell, radius, solids)) continue;
      const index = row * columns + col;
      for (const neighbor of [grid.get(index - columns), col ? grid.get(index - 1) : undefined]) {
        if (neighbor && clear(cell, neighbor)) {
          cell.neighbors.push(neighbor);
          neighbor.neighbors.push(cell);
        }
      }
      cells.push(cell);
      grid.set(index, cell);
    }
  }

  function closest(point: Point) {
    let nearest: Cell | undefined;
    let best = Infinity;
    for (const cell of cells) {
      const d = distance(cell, point);
      if (d < best && clear(point, cell)) {
        nearest = cell;
        best = d;
      }
    }
    return nearest;
  }

  // All four-way edges cost one step. Store the path in reverse for pop().
  function route(from: Point, to: Point): Point[] {
    const start = closest(from);
    const goal = closest(to);
    if (!start || !goal) return [];
    const queue = [start];
    const parent = new Map<Cell, Cell | undefined>([[start, undefined]]);
    for (const cell of queue) {
      if (cell === goal) {
        const path: Point[] = [];
        for (let p: Cell | undefined = goal; p; p = parent.get(p)) path.push({ x: p.x, z: p.z });
        return path;
      }
      for (const next of cell.neighbors) {
        if (parent.has(next)) continue;
        parent.set(next, cell);
        queue.push(next);
      }
    }
    return [];
  }

  return { clear, route, solids };
}
