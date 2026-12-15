import { createMovement } from "../physics/movement";
import type { createFloorRandom } from "./generation";
import { distance } from "./navigation";
import { footprint, placeRooms, placementLimits, placementTemplates } from "./placement";
import { createPlayer } from "./player";
import { compatibleDoors, type ActorPosition, type Room, type Socket } from "./room";
import type { RoomGraph } from "./room-graph";
import { validateTemplate } from "./validate-room";

type Layout = ReturnType<typeof placeRooms>;

function checkRooms(graph: RoomGraph, layout: Layout) {
  const rooms = new Map(layout.rooms.map(room => [room.instanceId, room]));
  if (rooms.size !== layout.rooms.length || rooms.size !== graph.rooms.length)
    throw new Error("missing or duplicate room");
  if (!Number.isSafeInteger(layout.halfExtent) || layout.halfExtent <= 0)
    throw new Error("invalid grid bounds");
  const cells = new Set<number>();
  for (const node of graph.rooms) {
    const room = rooms.get(node.id);
    if (!room) throw new Error(`missing room ${node.id}`);
    if (!!room.extraction !== (node.role === "extraction"))
      throw new Error(`${node.id}: missing or unexpected extraction pad`);
    if (!!room.transition !== (node.role === "transition"))
      throw new Error(`${node.id}: missing or unexpected transition pad`);
    const groundPoints: ActorPosition[] = [room.playerSpawn, ...room.enemySpawns, ...(room.lootSpawns ?? []),
      ...room.sockets.flatMap(s => [s, s.entry])];
    if (room.extraction) groundPoints.push(room.extraction);
    if (room.transition) groundPoints.push(room.transition);
    if (groundPoints.some(point => (point.y ?? 0) !== 0))
      throw new Error(`${node.id}: unsupported elevation on ground route`);
    const area = footprint(room, layout.halfExtent, cells);
    if (typeof area === "string") throw new Error(`${node.id}: ${area}`);
    for (const cell of area) cells.add(cell);

    // Rebase the live placement. Closed-door navigation connects every approach,
    // spawn and pad to one anchor without using ramps, vaults or jumps.
    try {
      validateTemplate(room);
    } catch (error) {
      throw new Error(`${node.id}: ${error instanceof Error ? error.message : error}`);
    }
  }
  if (cells.size !== layout.occupied.size || [...cells].some(c => !layout.occupied.has(c)))
    throw new Error("occupancy does not match room footprints");
  return rooms;
}

function checkConnections(graph: RoomGraph, layout: Layout, rooms: Map<string, Room>) {
  const { requiredPath, edges } = graph;
  const entry = graph.rooms.find(node => node.role === "entry");
  const destination = graph.rooms.find(node => node.role === "extraction" || node.role === "transition");
  if (!entry || !destination || requiredPath[0] !== entry.id || requiredPath.at(-1) !== destination.id)
    throw new Error("invalid entry or destination");
  if (layout.connections.length !== edges.length) throw new Error("missing or extra connection");
  for (let i = 1; i < requiredPath.length; i++) {
    const edge = edges[i - 1];
    if (edge?.from !== requiredPath[i - 1] || edge.to !== requiredPath[i])
      throw new Error("broken required path");
  }
  const used = new Set<Socket>();
  const reached = new Set([entry.id]);
  // GEN-003 orders the tree from entry outward. Every verified pair extends it.
  for (const [i, edge] of edges.entries()) {
    const link = layout.connections[i];
    if (link.id !== edge.id || link.from !== edge.from || link.to !== edge.to ||
        !reached.has(link.from) || reached.has(link.to)) throw new Error(`disconnected edge ${edge.id}`);
    const a = rooms.get(link.from)?.sockets.find(s => s.id === link.fromSocket);
    const b = rooms.get(link.to)?.sockets.find(s => s.id === link.toSocket);
    if (!a?.open || !b?.open || used.has(a) || used.has(b) ||
        !compatibleDoors(a, b) || a.x !== b.x || a.z !== b.z)
      throw new Error(`closed, reused or misaligned doors at ${edge.id}`);
    used.add(a);
    used.add(b);
    reached.add(link.to);
  }
  for (const room of rooms.values()) {
    if (!reached.has(room.instanceId)) throw new Error(`unreachable room ${room.instanceId}`);
    for (const socket of room.sockets) {
      if (socket.open && !used.has(socket)) throw new Error(`exposed perimeter at ${room.instanceId}/${socket.id}`);
    }
  }
}

function checkThresholds(rooms: Room[]) {
  const motion = createMovement(rooms);
  try {
    motion.step();
    for (const room of rooms) {
      const { radius } = createPlayer(room.playerSpawn);
      for (const door of room.sockets) {
        const delta = { x: door.x - door.entry.x, z: door.z - door.entry.z };
        function reachesBoundary() {
          const position = { ...door.entry };
          motion.movePlayer(position, delta, radius);
          return distance(position, door) < 0.001;
        }
        if (reachesBoundary() !== door.open)
          throw new Error(`incorrect door collision at ${room.instanceId}/${door.id}`);
        if (door.open && room.encounter) {
          motion.setLocked(room, true);
          if (reachesBoundary()) throw new Error(`lockdown bypass at ${room.instanceId}/${door.id}`);
          motion.setLocked(room, false);
        }
      }
    }
  } finally {
    motion.dispose();
  }
}

export function validateFloor(graph: RoomGraph, layout: Layout) {
  try {
    const rooms = checkRooms(graph, layout);
    checkConnections(graph, layout, rooms);
    checkThresholds(layout.rooms);
  } catch (error) {
    const destination = graph.rooms.find(node => node.id === graph.requiredPath.at(-1))?.role;
    const replay = { ...layout.metadata, destination, halfExtent: layout.halfExtent };
    throw new Error(`Invalid floor: ${error instanceof Error ? error.message : error}. ${JSON.stringify(replay)}`);
  }
}

// Keep the graph and advance its private stream for each replacement layout.
export function placeValidatedFloor(graph: RoomGraph, floor: ReturnType<typeof createFloorRandom>,
  limits = placementLimits, catalog = placementTemplates) {
  const maxLayouts = 3;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxLayouts; attempt++) {
    const layout = placeRooms(graph, floor, limits, catalog);
    try {
      validateFloor(graph, layout);
      return { ...layout, validationAttempts: attempt };
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`Rejected ${maxLayouts} layouts. ${lastError}`);
}
