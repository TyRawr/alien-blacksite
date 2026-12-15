import { shuffled, type createFloorRandom } from "./generation";
import type { RoomGraph } from "./room-graph";
import { alignedOrigin, compatibleDoors, instantiateRoom, roomGrid, rotations, type Room, type RoomTemplate } from "./room";
import { junction, templates } from "./templates";

const [entry, combat, final] = templates;
export const placementTemplates = {
  entry: [entry], encounter: [combat, junction], optional: [combat],
  transition: [{ ...entry, transition: { x: -5, z: 4, radius: 1.2 }, lootSpawns: [] }], extraction: [final],
} satisfies Record<RoomGraph["rooms"][number]["role"], RoomTemplate[]>;

export const placementLimits = { halfExtent: 64, maxAttempts: 4096 };

// Row-major cells in [-halfExtent, halfExtent). Reserve only after the full check.
export function footprint(room: Room, halfExtent: number, occupied: ReadonlySet<number>) {
  const stride = 2 * halfExtent;
  const cells: number[] = [];
  const left = (room.origin.x - room.width / 2) / roomGrid.cellSize;
  const bottom = (room.origin.z - room.depth / 2) / roomGrid.cellSize;
  const right = left + room.width / roomGrid.cellSize;
  const top = bottom + room.depth / roomGrid.cellSize;
  if (![left, bottom, right, top].every(Number.isSafeInteger) || right <= left || top <= bottom)
    return `invalid grid footprint for ${room.id}`;
  if (left < -halfExtent || bottom < -halfExtent || right > halfExtent || top > halfExtent) {
    return "outside grid bounds";
  }
  for (let z = bottom; z < top; z++) {
    for (let x = left; x < right; x++) {
      const cell = (z + halfExtent) * stride + x + halfExtent;
      if (occupied.has(cell)) {
        return "occupied cells";
      }
      cells.push(cell);
    }
  }
  return cells;
}

// The graph lists each child once after its parent. Entry is anchored at (0, 0).
export function placeRooms(graph: RoomGraph, floor: ReturnType<typeof createFloorRandom>,
  limits = placementLimits, catalog = placementTemplates) {
  const { halfExtent, maxAttempts } = limits;
  const { metadata, random } = floor;
  const rooms = new Map<string, Room>();
  const occupied = new Set<number>();
  const connections: { id: string; from: string; fromSocket: string; to: string; toSocket: string }[] = [];
  const destination = graph.rooms.find(node => node.id === graph.requiredPath.at(-1))?.role;
  let attempts = 0;
  let reason = "no compatible socket pair";
  function fail(message: string): never {
    throw new Error(`Placement failed: ${message}. ${JSON.stringify({ ...metadata, destination, limits, attempts })}`);
  }
  const stride = 2 * halfExtent;
  if (!Number.isSafeInteger(stride ** 2) || !Number.isInteger(halfExtent) || halfExtent < 1 ||
      !Number.isSafeInteger(maxAttempts) || maxAttempts < 1) fail("invalid limits");

  const nodes = new Map(graph.rooms.map(node => [node.id, node]));
  const order = [graph.requiredPath[0], ...graph.edges.map(edge => edge.to)];
  if (nodes.size !== graph.rooms.length || order.length !== nodes.size || new Set(order).size !== order.length ||
      order.some(id => !nodes.has(id))) fail("invalid graph order");

  // Prepare a seeded order once per node so backtracking never reshuffles candidates.
  const choices = order.map(id => {
    const node = nodes.get(id)!;
    const degree = graph.edges.filter(e => e.from === id || e.to === id).length;
    const options = catalog[node.role].filter(t => t.sockets.length >= degree)
      .flatMap(t => rotations.map(turn => instantiateRoom(t, undefined, turn)));
    if (!options.length) fail(`insufficient sockets for ${id}`);
    return shuffled(options, random);
  });

  function search(index: number): boolean {
    if (index === order.length) return true;
    const id = order[index];
    const edge = graph.edges[index - 1];
    const parent = edge && rooms.get(edge.from);
    if (edge && !parent) fail("parent must precede child");
    const exits = parent ? parent.sockets.filter(s => !s.open) : [undefined];
    for (const local of choices[index]) {
      for (const exit of exits) {
        const entrances = exit ? local.sockets.filter(s => compatibleDoors(exit, s)) : [undefined];
        for (const entrance of entrances) {
          if (attempts >= maxAttempts) fail("attempt limit reached");
          attempts++;
          const origin = exit && entrance ? alignedOrigin(exit, entrance) : undefined;
          const room = instantiateRoom(local, origin);
          room.instanceId = id;
          const cells = footprint(room, halfExtent, occupied);
          if (typeof cells === "string") {
            reason = cells;
            continue;
          }
          for (const cell of cells) occupied.add(cell);
          rooms.set(id, room);
          if (exit && entrance) {
            exit.open = true;
            room.sockets.find(s => s.id === entrance.id)!.open = true;
            connections.push({ ...edge, fromSocket: exit.id, toSocket: entrance.id });
          }
          if (search(index + 1)) return true;
          if (exit) {
            exit.open = false;
            connections.pop();
          }
          rooms.delete(id);
          for (const cell of cells) occupied.delete(cell);
        }
      }
    }
    return false;
  }

  if (!search(0)) fail(reason);
  return { metadata, rooms: [...rooms.values()], connections, occupied, halfExtent, attempts };
}
