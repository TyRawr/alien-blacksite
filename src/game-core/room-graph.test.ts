import { expect, test } from "vitest";
import { createFloorRandom, generationVersions } from "./generation";
import { createRoomGraph, defaultGraphRules } from "./room-graph";

function stream(expeditionSeed: number, floorIndex = 0) {
  return createFloorRandom({ ...generationVersions, expeditionSeed, floorIndex }).random;
}

test("seed 11 replays the required path first, then optional edges in stable order", () => {
  const graph = createRoomGraph(stream(11), "extraction");
  expect(graph.requiredPath).toEqual(["route-0", "route-1", "route-2", "route-3"]);
  expect(graph.edges.map(edge => edge.id)).toEqual([
    "route-0:route-1", "route-1:route-2", "route-2:route-3",
    "route-1:branch-0", "route-2:branch-1",
  ]);
  expect(graph.rooms.map(room => room.mandatoryEncounter)).toEqual([false, true, true, true, false, false]);
  createRoomGraph(stream(11, 5), "transition");
  expect(createRoomGraph(stream(11), "extraction")).toEqual(graph);
});

test("minimum floor has one edge and no optional rooms", () => {
  const graph = createRoomGraph(stream(0), "transition", {
    minRouteRooms: 2, maxRouteRooms: 2, minBranches: 0, maxBranches: 0,
  });
  expect(graph.rooms.map(room => room.role)).toEqual(["entry", "transition"]);
  expect(graph.rooms.some(room => room.mandatoryEncounter)).toBe(false);
  expect(graph.edges).toEqual([{ id: "route-0:route-1", from: "route-0", to: "route-1" }]);
});

test("branch minimum reserves internal junctions and the largest graph fits the cap", () => {
  const graph = createRoomGraph(() => 0, "transition", {
    minRouteRooms: 2, maxRouteRooms: 17, minBranches: 15, maxBranches: 15,
  });
  expect(graph.rooms).toHaveLength(32);
  expect(graph.requiredPath).toHaveLength(17);
  expect(new Set(graph.edges.slice(16).map(edge => edge.from)).size).toBe(15);
});

test.each([
  { minRouteRooms: 1 }, { maxRouteRooms: 2 }, { maxRouteRooms: 31 },
  { minBranches: -1 }, { minBranches: 3 }, { maxBranches: 3 },
  { minBranches: 0.5 }, { maxBranches: NaN },
])("rejects impossible or invalid ranges %o", patch => {
  expect(() => createRoomGraph(stream(0), "transition", { ...defaultGraphRules, ...patch })).toThrow(RangeError);
});

test("out-of-range draws cannot exceed configured limits", () => {
  expect(() => createRoomGraph(() => 1, "transition")).toThrow(RangeError);
});

test("default seeds vary while preserving connectivity, socket limits and progression", () => {
  const lengths = new Set<number>();
  const branches = new Set<number>();
  for (let seed = 0; seed < 64; seed++) {
    const destination = seed % 2 ? "extraction" : "transition";
    const { rooms, edges, requiredPath } = createRoomGraph(stream(seed), destination);
    lengths.add(requiredPath.length);
    branches.add(rooms.length - requiredPath.length);
    expect(rooms.filter(r => r.role === "entry").map(r => r.id)).toEqual([requiredPath[0]]);
    expect(rooms.filter(r => r.role === "transition" || r.role === "extraction")).toEqual([
      { id: requiredPath.at(-1), role: destination, mandatoryEncounter: destination === "extraction" },
    ]);
    expect(rooms.filter(r => r.role !== "optional").map(r => r.id)).toEqual(requiredPath);
    expect(rooms.filter(r => r.role === "optional").every(r => !r.mandatoryEncounter)).toBe(true);
    const degree = new Map(rooms.map(room => [room.id, 0]));
    expect(degree.size).toBe(rooms.length);
    expect(new Set(edges.map(e => e.id)).size).toBe(edges.length);
    // Each ordered edge must extend the connected tree with exactly one new node.
    const reached = new Set([requiredPath[0]]);
    for (const { from, to } of edges) {
      expect(reached.has(from)).toBe(true);
      expect(reached.has(to)).toBe(false);
      reached.add(to);
      degree.set(from, degree.get(from)! + 1);
      degree.set(to, degree.get(to)! + 1);
    }
    expect(reached).toEqual(new Set(degree.keys()));
    for (const { id, role } of rooms) {
      if (role === "encounter") expect([2, 3]).toContain(degree.get(id));
      else expect(degree.get(id)).toBe(1);
    }
    expect(edges.slice(0, requiredPath.length - 1).map(e => [e.from, e.to]))
      .toEqual(requiredPath.slice(1).map((id, i) => [requiredPath[i], id]));
  }
  expect(lengths).toEqual(new Set([3, 4]));
  expect(branches).toEqual(new Set([0, 1, 2]));
});
