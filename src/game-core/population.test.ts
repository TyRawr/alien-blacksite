import { arrivalDelay } from "./waves";
import { expect, test, vi } from "vitest";
import { segmentBlocked } from "./collision";
import { createEncounter } from "./encounter";
import { createFloorRandom, generationVersions } from "./generation";
import { populateFloor } from "./population";
import { createRoomGraph } from "./room-graph";
import { placeValidatedFloor } from "./validate-floor";
import { tickSeconds } from "./time";

function setup(seed = 11, destination: "extraction" | "transition" = "extraction") {
  const floor = createFloorRandom({ ...generationVersions, expeditionSeed: seed, floorIndex: 0 });
  const graph = createRoomGraph(floor.random, destination);
  const layout = placeValidatedFloor(graph, floor);
  return { graph, layout, floor };
}

function generate() {
  const { graph, layout, floor } = setup();
  return populateFloor(graph, layout, floor);
}

test("seeded roles preserve rotated wave and reward slots and isolate repeated templates", () => {
  const { graph, layout, floor } = setup();
  const original = structuredClone(layout);
  const populated = populateFloor(graph, layout, floor);
  expect(populated).toEqual(generate());
  expect(layout).toEqual(original);
  const [entry, a, b, final, left, right] = populated.rooms;
  expect(entry.enemySpawns).toEqual([]);
  expect(entry.encounter).toBeUndefined();
  expect(populated.rooms.map(r => r.lightingPreset)).toEqual(["entry", "combat", "combat", "final", "combat", "combat"]);
  expect(populated.rooms.map(r => r.encounter?.waves.map(w => w.quantity))).toEqual([
    undefined, [3, 5], [3, 5], [4, 6, 8], [3], [3],
  ]);
  expect(a.encounter).not.toBe(b.encounter);
  expect(left.encounter).not.toBe(right.encounter);
  for (const [index, room] of populated.rooms.entries()) {
    const slots = [...room.enemySpawns];
    if (room.initialLoot) slots.push(...room.lootSpawns!);
    expect(new Set(slots)).toEqual(new Set(layout.rooms[index].enemySpawns));
  }
  expect(left.initialLoot).toEqual({ type: "energy", amount: 25 });
  expect(right.initialLoot).toEqual({ type: "health", amount: 25 });
  expect(left.lootSpawns).toEqual([{ x: 14, z: -15 }]);
  // Sightlines from the incoming approach to the first ranged slot.
  const blocked = populated.connections.flatMap(edge => {
    const room = populated.rooms.find(r => r.instanceId === edge.to)!;
    if (!room.encounter?.waves[0].first) return [];
    const door = room.sockets.find(s => s.id === edge.toSocket)!;
    return [segmentBlocked(door.entry, room.enemySpawns[0], room.obstacles)];
  });
  expect(blocked).toEqual([false, false, true, true]);
});

test("transition stays safe even when a template supplies enemy candidates", () => {
  const { graph, layout, floor } = setup(3, "transition");
  layout.rooms[2].enemySpawns = [{ ...layout.rooms[2].origin }];
  const { rooms } = populateFloor(graph, layout, floor);
  expect(rooms[2]).toMatchObject({ enemySpawns: [], lightingPreset: "entry", mandatoryEncounter: false });
  expect(rooms[2].encounter).toBeUndefined();
});

test("rejects a required wave without a spare spawn", () => {
  const { graph, layout, floor } = setup(3);
  layout.rooms[1].enemySpawns = layout.rooms[1].enemySpawns.slice(0, 5);
  expect(() => populateFloor(graph, layout, floor)).toThrow(/route-1.*insufficient wave capacity.*expeditionSeed/);
});

test("all mandatory waves clear with one slot occupied and optional rooms unvisited", ({ onTestFinished }) => {
  const { rooms } = generate();
  const game = createEncounter(rooms[0], () => {}, rooms.slice(1), undefined, () => 0);
  onTestFinished(game.dispose);
  const advance = (dt = tickSeconds) => game.advance(dt, { right: 0, up: 0 }, () => false);
  expect(game.enemies.size).toBe(0);
  expect(game.pickups.size).toBe(0);
  for (const room of rooms.filter(r => r.mandatoryEncounter)) {
    expect(game.extraction?.unlocked).toBe(false);
    game.player.position = { ...room.enemySpawns[0] };
    advance();
    for (const [i, wave] of room.encounter!.waves.entries()) {
      if (i) advance(room.encounter!.delay);
      expect(game.barriers?.length).toBe(room.sockets.filter(s => s.open).length);
      advance(arrivalDelay);
      expect(game.enemies.size).toBe(wave.quantity);
      // Resolve each live target through the real damage and wave callbacks.
      for (const enemy of game.enemies) {
        game.shots.add({ position: { ...enemy.position }, previous: { ...enemy.position },
          velocity: { x: 1, z: 0 }, height: 0.9, remaining: 1, damage: 100 });
      }
      advance();
      expect(game.enemies.size).toBe(0);
    }
    expect(game.waveStatus?.phase).toBe("Cleared");
    expect(game.barriers).toBeUndefined();
  }
  expect(game.visitedRooms.size).toBe(4);
  expect(game.extraction?.unlocked).toBe(true);
  game.player.position = { ...rooms[3].extraction! };
  advance();
  expect(game.extract()).toBe(true);
});

test("optional rewards spawn on visit without using live drop rolls and reset independently", ({ onTestFinished }) => {
  const { rooms } = generate();
  const rolls = vi.fn(() => 0);
  const game = createEncounter(rooms[0], () => {}, rooms.slice(1), undefined, rolls);
  onTestFinished(game.dispose);
  const branch = rooms[4];
  for (let run = 0; run < 2; run++) {
    game.player.position = { ...branch.playerSpawn };
    game.advance(2 * tickSeconds, { right: 0, up: 0 }, () => false);
    expect(game.enemies.size).toBe(2);
    game.advance(arrivalDelay, { right: 0, up: 0 }, () => false);
    expect(game.enemies.size).toBe(3);
    expect(game.pickups.size).toBe(1);
    const [pickup] = game.pickups;
    const bonuses = [...game.gear.active].filter(g => !g.crate);
    expect(bonuses).toHaveLength(1);
    expect(bonuses[0].position).toEqual(branch.lootSpawns![0]);
    expect(bonuses[0].item).toHaveProperty("instanceId");
    expect(pickup.definition).toEqual(branch.initialLoot);
    expect(pickup.position).toEqual(branch.lootSpawns![0]);
    expect(pickup.position).not.toBe(branch.lootSpawns![0]);
    game.energy.current = 40;
    game.energy.delay = 1;
    game.player.position = { ...pickup.position };
    game.advance(tickSeconds, { right: 0, up: 0 }, () => false);
    expect(game.energy.current).toBe(65);
    expect(game.pickups.size).toBe(0);
    game.reset();
    expect(game.pickups.size).toBe(0);
  }
  expect(rolls).not.toHaveBeenCalled();
});

test("a blocked branch reward cannot pass post-population validation", () => {
  const { graph, layout, floor } = setup();
  const branch = layout.rooms[4];
  branch.obstacles = [...branch.obstacles, { x: 14, z: -15, width: 1, depth: 1, height: 1 }];
  expect(() => populateFloor(graph, layout, floor)).toThrow(/branch-0.*invalid spawn or entry.*expeditionSeed/);
});
