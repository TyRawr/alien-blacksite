/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { generateFloor } from "./expedition";
import { createFloorRandom, generationVersions } from "./game-core/generation";
import { placementLimits } from "./game-core/placement";
import { populateFloor } from "./game-core/population";
import { createRoomGraph } from "./game-core/room-graph";
import { placeValidatedFloor } from "./game-core/validate-floor";

const routine = [0, 1, 3, 11, 42, 12345, 0x80000000, 0xffffffff];
const seeds = new Set(routine);
if (import.meta.env.MODE === "sweep") {
  for (let i = 0; i < 128; i++) seeds.add(i);
}

function sample(expeditionSeed: number, floorIndex: number, floorCount: number, limits = placementLimits) {
  const inputs = { expeditionSeed, floorIndex, floorCount, ...generationVersions };
  try {
    const floor = createFloorRandom(inputs);
    const destination = floorIndex + 1 === floorCount ? "extraction" : "transition";
    const graph = createRoomGraph(floor.random, destination);
    const layout = placeValidatedFloor(graph, floor, limits);
    const { rooms } = populateFloor(graph, layout, floor);
    expect(layout.attempts).toBeLessThanOrEqual(limits.maxAttempts);
    expect(graph.edges).toHaveLength(rooms.length - 1);
    expect(rooms[0].instanceId).toBe(graph.requiredPath[0]);
    expect(rooms[0].encounter).toBeUndefined();
    expect(rooms.find(r => r[destination])?.instanceId).toBe(graph.requiredPath.at(-1));
    for (const room of rooms) {
      const index = graph.requiredPath.indexOf(room.instanceId);
      const required = index > 0 && !room.transition;
      expect(room.mandatoryEncounter).toBe(required);
      expect(Boolean(room.encounter?.waves.length)).toBe(required || index === -1);
      expect(Boolean(room.initialLoot)).toBe(index === -1);
    }
    // Independently regenerate through the client entry point, including spawn order and loot.
    expect(generateFloor(expeditionSeed, floorIndex, floorCount).rooms).toStrictEqual(rooms);
    return { rooms, layout, routeLength: graph.requiredPath.length };
  } catch (error) {
    throw new Error(`${JSON.stringify(inputs)}: ${error}`);
  }
}

test("bounded placement failure includes replay inputs and reason", () => {
  expect(() => sample(3, 1, 2, { ...placementLimits, maxAttempts: 1 }))
    .toThrow(/"expeditionSeed":3,"floorIndex":1,"floorCount":2,"generatorVersion":\d+,"contentVersion":\d+.*attempt limit reached.*"attempts":1/);
});

test("seeded routes and initial content replay across expedition lengths", () => {
  const start = performance.now();
  const failures: string[] = [];
  const layouts = new Set<string>();
  const rewards = new Set<string>();
  const routes = new Set<number>();
  let placementRetries = 0;
  let validationRetries = 0;
  for (const seed of seeds) {
    for (const [index, count] of [[0, 1], [0, 2], [1, 2]]) {
      try {
        const { rooms, layout, routeLength } = sample(seed, index, count);
        placementRetries += layout.attempts - rooms.length;
        validationRetries += layout.validationAttempts - 1;
        routes.add(routeLength);
        if (index === 0 && count === 1) layouts.add(JSON.stringify(rooms.map(r => r.origin)));
        for (const room of rooms) if (room.initialLoot) rewards.add(JSON.stringify(room.initialLoot));
      } catch (error) {
        failures.push(String(error));
      }
    }
  }
  console.info({ seeds: seeds.size, cases: seeds.size * 3, failures: failures.length,
    placementRetries, validationRetries, layouts: layouts.size, rewards: rewards.size,
    elapsedMs: Math.round(performance.now() - start) });
  expect(failures).toEqual([]);
  expect(routes.size).toBeGreaterThan(1);
  expect(layouts.size).toBeGreaterThanOrEqual(4);
  expect(rewards.size).toBeGreaterThan(1);
}, import.meta.env.MODE === "sweep" ? 300_000 : 30_000);
