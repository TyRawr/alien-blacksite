import { expect, test } from "vitest";
import { createFloorRandom, generationVersions } from "./generation";
import { placeRooms, placementLimits, placementTemplates } from "./placement";
import { createRoomGraph } from "./room-graph";
import { placeValidatedFloor, validateFloor } from "./validate-floor";

function setup(seed = 11, destination: "transition" | "extraction" = "extraction") {
  const floor = createFloorRandom({ ...generationVersions, expeditionSeed: seed, floorIndex: 0 });
  const graph = createRoomGraph(floor.random, destination);
  return { graph, floor };
}

test.each(["transition", "extraction"] as const)("branches, sealed doors and optional ramps allow a walk to %s", destination => {
  const { graph, floor } = setup(11, destination);
  const layout = placeValidatedFloor(graph, floor);
  expect(layout.validationAttempts).toBe(1);
  expect(layout.rooms).toHaveLength(6);
  expect(layout.rooms[0].surfaces?.some(s => s.kind === "ramp")).toBe(true);
  expect(layout.rooms[4].sockets.some(s => !s.open)).toBe(true);
});

type Layout = ReturnType<typeof placeRooms>;
const invalid: [string, (layout: Layout) => void, RegExp][] = [
  ["blocked door", ({ rooms }) => {
    const room = rooms[0];
    room.obstacles = [...room.obstacles, { x: 7, z: 0, width: 0.5, depth: 2, height: 1 }];
  }, /blocked door approach/],
  ["isolated enemy", ({ rooms }) => {
    const room = rooms[1];
    room.obstacles = [{ ...room.origin, width: 1, depth: 19, height: 1.2 }];
    room.enemySpawns = [{ x: room.origin.x + 5, z: room.origin.z }];
  }, /unreachable spawn/],
  ["unpaired opening", ({ rooms }) => { rooms[4].sockets.find(s => !s.open)!.open = true; }, /exposed perimeter/],
  ["unsupported rise", ({ rooms }) => { rooms[0].surfaces![1].height = 2; }, /invalid traversal height/],
  ["raised threshold", ({ rooms }) => {
    Object.assign(rooms[0].sockets[0].entry, { y: 1 });
  }, /unsupported elevation/],
  ["mandatory climb", ({ rooms }) => {
    rooms[0].obstacles = [];
    rooms[0].surfaces = [{ kind: "platform", x: 0, z: 0, height: 0.8, width: 2, depth: 13 }];
  }, /unreachable spawn or entry/],
  ["disconnection", layout => { layout.connections.pop(); }, /missing or extra connection/],
  ["offset socket", ({ rooms }) => { rooms[0].sockets[0].z = 1; }, /misaligned doors/],
  ["missing pad", ({ rooms }) => { rooms[3].extraction = undefined; }, /missing or unexpected extraction/],
  ["overlap", ({ rooms }) => { rooms[1].origin = rooms[0].origin; }, /occupied cells/],
  ["stale grid", layout => { layout.occupied.clear(); }, /occupancy/],
];

test.each(invalid)("rejects %s with replay details", (_, mutate, reason) => {
  const { graph, floor } = setup();
  const layout = placeRooms(graph, floor);
  mutate(layout);
  expect(() => validateFloor(graph, layout)).toThrow(new RegExp(reason.source + '.*"expeditionSeed":11.*"floorIndex":0'));
});

test("an impossible catalog exhausts validation retries and preserves replay details", () => {
  const { graph, floor } = setup(3);
  const [entry] = placementTemplates.entry;
  expect(() => placeValidatedFloor(graph, floor, placementLimits, {
    ...placementTemplates, entry: [{ ...entry, wallHeight: 6 }],
  })).toThrow(/Rejected 3 layouts.*vertical envelope.*"expeditionSeed":3/);
});

test("deterministic retry replaces a rejected template and preserves the graph", () => {
  const [entry] = placementTemplates.entry;
  const catalog = { ...placementTemplates, entry: [entry, { ...entry, wallHeight: 6 }] };
  function replay() {
    const { graph, floor } = setup(3);
    return placeValidatedFloor(graph, floor, placementLimits, catalog);
  }
  const accepted = replay();
  expect(accepted.validationAttempts).toBe(2);
  expect(accepted.rooms[0].wallHeight).toBe(entry.wallHeight);
  expect(accepted).toEqual(replay());
});

test("a required route cannot skip across rooms without an edge", () => {
  const { graph, floor } = setup();
  const layout = placeRooms(graph, floor);
  graph.requiredPath.splice(1, 1);
  expect(() => validateFloor(graph, layout)).toThrow(/broken required path/);
});

test("a transition requires a reachable pad clear of cover", () => {
  const { graph, floor } = setup(3, "transition");
  const layout = placeRooms(graph, floor);
  const destination = layout.rooms.find(r => r.transition)!;
  destination.transition = { ...destination.obstacles[0], radius: 1 };
  expect(() => validateFloor(graph, layout)).toThrow(/invalid spawn or entry/);
  destination.transition = undefined;
  expect(() => validateFloor(graph, layout)).toThrow(/missing or unexpected transition pad/);
});
