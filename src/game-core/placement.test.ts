import { roomSolids, segmentBlocked } from "./collision";
import { expect, test } from "vitest";
import { createFloorRandom, generationVersions } from "./generation";
import { placeRooms, placementLimits, placementTemplates } from "./placement";
import { createRoomGraph } from "./room-graph";
import { compatibleDoors, rotations } from "./room";
import { junction } from "./templates";
import { validateTemplate } from "./validate-room";

function setup(expeditionSeed: number, destination: "transition" | "extraction" = "extraction") {
  const floor = createFloorRandom({ ...generationVersions, expeditionSeed, floorIndex: 0 });
  const graph = createRoomGraph(floor.random, destination);
  return { floor, graph };
}

function generate(seed: number, halfExtent = 64) {
  const { graph, floor } = setup(seed);
  return placeRooms(graph, floor, { ...placementLimits, halfExtent });
}

test("junction approaches clear cover in every orientation", () => {
  for (const rotation of rotations) validateTemplate(junction, rotation);
});

test("seed 11 backtracks and reproduces a branched layout without stale reservations", () => {
  const layout = generate(11);
  expect(layout.attempts).toBeGreaterThan(layout.rooms.length);
  expect(layout).toEqual(generate(11));
  expect(layout.rooms.map(r => [r.instanceId, r.origin.x, r.origin.z, r.rotation])).toEqual([
    ["route-0", 0, 0, 0], ["route-1", 18, -2, 180], ["route-2", 38, -6, 90],
    ["route-3", 36, -28, 270], ["branch-0", 14, -22, 90], ["branch-1", 42, 14, 270],
  ]);
});

test("all occupied cells and open doors correspond exactly to the generated graph", () => {
  for (let seed = 0; seed < 64; seed++) {
    const { graph, floor } = setup(seed, seed % 2 ? "extraction" : "transition");
    const { rooms, occupied, connections, halfExtent } = placeRooms(graph, floor);
    expect(connections.map(({ id, from, to }) => ({ id, from, to }))).toEqual(graph.edges);
    const used = new Set<string>();
    for (const edge of connections) {
      const sockets = [edge.from, edge.to].map((id, i) => {
        const key = i ? edge.toSocket : edge.fromSocket;
        const socket = rooms.find(r => r.instanceId === id)!.sockets.find(s => s.id === key)!;
        expect(socket.open).toBe(true);
        used.add(id + ":" + key);
        return socket;
      });
      expect(compatibleDoors(sockets[0], sockets[1])).toBe(true);
      expect(sockets[0]).toMatchObject({ x: sockets[1].x, z: sockets[1].z });
    }
    expect(used.size).toBe(2 * graph.edges.length);
    let area = 0;
    for (const room of rooms) {
      for (const socket of room.sockets) {
        expect(socket.open).toBe(used.has(room.instanceId + ":" + socket.id));
      }
      expect(Math.abs(room.origin.x) + room.width / 2).toBeLessThanOrEqual(halfExtent);
      expect(Math.abs(room.origin.z) + room.depth / 2).toBeLessThanOrEqual(halfExtent);
      area += room.width * room.depth;
      for (let z = room.origin.z - room.depth / 2; z < room.origin.z + room.depth / 2; z++) {
        for (let x = room.origin.x - room.width / 2; x < room.origin.x + room.width / 2; x++) {
          const key = (z + halfExtent) * 2 * halfExtent + x + halfExtent;
          if (!occupied.has(key)) throw new Error(`Missing cell ${x},${z} on seed ${seed}`);
        }
      }
    }
    expect(occupied.size).toBe(area);
  }
});

test("a tight grid rejects the starting footprint and reports replay data", () => {
  expect(() => generate(11, 7)).toThrow(/outside grid bounds.*"expeditionSeed":11.*"floorIndex":0.*"halfExtent":7/);
  expect(() => generate(11, 0)).toThrow(/invalid limits/);
});

test("bounded failures never modify templates or affect a fresh replay", () => {
  const before = structuredClone(placementTemplates);
  const { graph, floor } = setup(11);
  expect(() => placeRooms(graph, floor, { ...placementLimits, maxAttempts: 3 }))
    .toThrow(/attempt limit reached.*"attempts":3/);
  expect(placementTemplates).toEqual(before);
  expect(generate(11).rooms).toHaveLength(6);
});

test.each([{ width: 2 }, { type: "transition" as const }])("rejects incompatible openings %o", patch => {
  const { graph, floor } = setup(3);
  const [entry] = placementTemplates.entry;
  const incompatible = { ...entry, sockets: entry.sockets.map(s => ({ ...s, ...patch })) };
  expect(() => placeRooms(graph, floor, placementLimits, { ...placementTemplates, entry: [incompatible] }))
    .toThrow(/no compatible socket pair/);
});

test("degree-three nodes cannot use a two-door template", () => {
  const { graph, floor } = setup(11);
  expect(() => placeRooms(graph, floor, placementLimits, {
    ...placementTemplates, encounter: placementTemplates.optional,
  })).toThrow(/insufficient sockets for route-1/);
});

test("neighboring branches without a graph edge keep their shared wall and spare gates sealed", () => {
  const { rooms } = generate(18);
  const [a, b] = rooms.filter(r => r.instanceId.startsWith("branch-"));
  expect(a.origin.x - a.width / 2).toBe(b.origin.x + b.width / 2);
  const solids = [...roomSolids(a), ...roomSolids(b)];
  expect(segmentBlocked({ x: -5, z: 40 }, { x: -3, z: 40 }, solids)).toBe(true);
  for (const room of [a, b]) {
    const unused = room.sockets.find(s => !s.open)!;
    expect(segmentBlocked(unused.entry, unused, solids)).toBe(true);
  }
});
