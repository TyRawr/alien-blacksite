import { canOccupy, roomSolids } from "./collision";
import { crawler } from "./enemies";
import { createClearanceCheck, createNavigation, distance } from "./navigation";
import { createPlayer, jumpConfig, playerHeight } from "./player";
import { instantiateRoom, opposite, type Point, type RoomTemplate } from "./room";

export function validateTemplate(template: RoomTemplate) {
  const { id, width, depth, wallThickness: t, wallHeight, sockets, obstacles } = template;
  const positive = (n: number) => Number.isFinite(n) && n > 0;
  const fail = (reason: string): never => { throw new Error(`Room ${id}: ${reason}`); };
  if (!id.trim() || ![width, depth, t, wallHeight].every(positive) ||
      2 * t >= Math.min(width, depth)) fail("invalid dimensions or ID");

  const surfaces = template.surfaces ?? [];
  // Reserve headroom for a full jump inside the provisional four-unit storey.
  const maxRise = jumpConfig.launchSpeed ** 2 / (2 * jumpConfig.gravity);
  if (surfaces.some(s => s.height + playerHeight + maxRise > 4 || (s.kind === "ramp" && s.height >= s.width)))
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

  const radius = createPlayer(template.playerSpawn).radius;
  const room = instantiateRoom(template);
  if (!sockets.length) fail("missing door socket");
  for (const [i, s] of sockets.entries()) {
    if (!Object.hasOwn(opposite, s.facing)) fail("invalid door orientation");
    const horizontal = s.facing === "north" || s.facing === "south";
    const axis = horizontal ? "x" : "z";
    const sign = s.facing === "north" || s.facing === "east" ? 1 : -1;
    if ((horizontal ? s.z : s.x) !== sign * (horizontal ? depth : width) / 2 ||
        !(Math.abs(s[axis]) + s.width / 2 <= (horizontal ? width : depth) / 2 - t))
      fail("door must fit its boundary");
    if (s.width < 2 * Math.max(radius, crawler.radius)) fail("door too narrow");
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
  if (room.extraction) {
    check(room.extraction);
    if (!positive(room.extraction.radius) || !canOccupy(room.extraction, room.extraction.radius, closed))
      fail("invalid extraction pad");
  }
  for (const point of room.lootSpawns ?? []) check(point);
}
