import { canOccupy, roomSolids } from "./collision";
import { crawler } from "./enemies";
import { createClearanceCheck, createNavigation, distance } from "./navigation";
import { createPlayer, jumpConfig, playerHeight } from "./player";
import { instantiateRoom, opposite, roomGrid, rotatedSize, rotations, type Rotation, type Point, type RoomTemplate } from "./room";

export function validateTemplate(source: RoomTemplate, rotation: Rotation = 0) {
  const fail = (reason: string): never => { throw new Error(`Room ${source.id}: ${reason}`); };
  if (source.sockets.some(s => !Object.hasOwn(opposite, s.facing)))
    fail("invalid door orientation");
  if (source.surfaces?.some(s => !rotations.includes(s.rotation ?? 0)))
    fail("invalid surface rotation");
  const room = instantiateRoom(source, undefined, rotation);
  const { id, width, depth, wallThickness: t, wallHeight, sockets, obstacles } = room;
  const positive = (n: number) => Number.isFinite(n) && n > 0;
  if (!id.trim() || ![width, depth, t, wallHeight].every(positive) ||
      2 * t >= Math.min(width, depth)) fail("invalid dimensions or ID");

  const surfaces = room.surfaces ?? [];
  // Centered rooms must put both edges on cell boundaries.
  if (![width, depth].every(n => Number.isSafeInteger(n / (2 * roomGrid.cellSize))))
    fail("footprint must span an even number of cells");
  if (wallHeight > roomGrid.verticalEnvelope || obstacles.some(b => b.height > roomGrid.verticalEnvelope))
    fail("geometry exceeds vertical envelope");
  const maxRise = jumpConfig.launchSpeed ** 2 / (2 * jumpConfig.gravity);
  if (obstacles.some(b => b.walkable && b.height + playerHeight + maxRise > roomGrid.verticalEnvelope))
    fail("insufficient jump clearance above walkable cover");
  if (surfaces.some(s => s.height + playerHeight + maxRise > roomGrid.verticalEnvelope ||
      (s.kind === "ramp" && s.height >= rotatedSize(s, s.rotation ?? 0).width)))
    fail("invalid traversal height or slope");
  const blocks = [...obstacles, ...surfaces];
  for (const [i, a] of blocks.entries()) {
    if (![a.width, a.depth, a.height].every(positive) ||
        !(Math.abs(a.x) + a.width / 2 <= width / 2 - t) ||
        !(Math.abs(a.z) + a.depth / 2 <= depth / 2 - t)) fail("invalid obstacle");
    for (const b of blocks.slice(i + 1)) {
      if (Math.abs(a.x - b.x) < (a.width + b.width) / 2 - 1e-8 &&
          Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 - 1e-8) fail("overlapping obstacles");
    }
  }

  const radius = createPlayer(room.playerSpawn).radius;

  if (!sockets.length) fail("missing door socket");
  const ids = new Set<string>();
  for (const [i, s] of sockets.entries()) {
    if (!s.id?.trim() || ids.has(s.id)) fail("invalid socket ID");
    ids.add(s.id);
    const horizontal = s.facing === "north" || s.facing === "south";
    const axis = horizontal ? "x" : "z";
    const sign = s.facing === "north" || s.facing === "east" ? 1 : -1;
    if ((horizontal ? s.z : s.x) !== sign * (horizontal ? depth : width) / 2 ||
        !(Math.abs(s[axis]) + s.width / 2 <= (horizontal ? width : depth) / 2 - t))
      fail("door must fit its boundary");
    if (!Number.isInteger(s[axis] / roomGrid.cellSize)) fail("off-grid socket");
    if (s.width <= 2 * Math.max(radius, crawler.radius)) fail("door too narrow");
    for (const other of sockets.slice(i + 1)) {
      if (other.facing === s.facing && Math.abs(s[axis] - other[axis]) < (s.width + other.width) / 2)
        fail("overlapping doors");
    }
    room.sockets[i].open = true;
  }

  const clear = createClearanceCheck([...roomSolids(room), ...surfaces], radius);
  for (const socket of sockets) {
    if (!clear(socket.entry, socket)) fail("blocked door approach");
  }
  for (const socket of room.sockets) socket.open = false;
  const closed = [...roomSolids(room), ...surfaces];
  const paths = createNavigation(room, closed, radius);
  const check = (point: Point) => {
    if (!(Math.abs(point.x) < width / 2 && Math.abs(point.z) < depth / 2) ||
        !canOccupy(point, radius, closed)) fail("invalid spawn or entry");
    if (!paths.route(room.playerSpawn, point).length) fail("unreachable spawn or entry");
  };
  const starts = [room.playerSpawn, ...room.enemySpawns];
  for (const [i, spawn] of starts.entries()) {
    check(spawn);
    for (const other of starts.slice(i + 1)) {
      if (distance(spawn, other) < (i === 0 ? radius : crawler.radius) + crawler.radius)
        fail("overlapping spawns");
    }
  }
  for (const socket of sockets) check(socket.entry);
  for (const pad of [room.extraction, room.transition]) {
    if (!pad) continue;
    check(pad);
    if (!positive(pad.radius) || !canOccupy(pad, pad.radius, closed))
      fail(pad === room.extraction ? "invalid extraction pad" : "invalid transition pad");
  }
  for (const point of room.lootSpawns ?? []) check(point);
}
