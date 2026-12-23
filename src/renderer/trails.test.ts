import { routePanels } from "./deck";
import { testRoom } from "../game-core/room";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test } from "vitest";
import { generateFloor } from "../expedition";
import { roomSolids } from "../game-core/collision";
import { distance, createClearanceCheck } from "../game-core/navigation";
import { createScene } from "./scene";
import { floorTrails } from "./trails";

test("trails link clear thresholds to the pad and fork only toward reward rooms", () => {
  for (const seed of [3, 11, 42, 1234]) for (const floor of [0, 1]) {
    const { rooms } = generateFloor(seed, floor);
    const { main: paths, branches } = floorTrails(rooms);
    const main = [...paths.values()];
    const route = rooms.filter(r => !r.initialLoot);
    expect(main).toHaveLength(route.length);
    expect(main[0][0]).toEqual(route[0].playerSpawn);
    const last = route.at(-1)!;
    expect(main.at(-1)!.at(-1)).toEqual(last.transition ?? last.extraction);
    main.forEach((path, i) => {
      const room = route[i];
      const clear = createClearanceCheck([...roomSolids(room), ...room.surfaces ?? []], .45);
      expect(path.slice(1).every((p, j) => clear(path[j], p))).toBe(true);
      if (i) expect(path[0]).toMatchObject({ x: main[i-1].at(-1)!.x, z: main[i-1].at(-1)!.z });
    });
    const rewards = rooms.filter(r => r.initialLoot);
    expect(branches.size).toBe(rewards.length * 2);
    for (const [owner, path] of branches) {
      if (owner.initialLoot) continue;
      const join = path[0];
      expect(main.some(line => line.slice(1).some((b, i) =>
        Math.abs(distance(line[i], join) + distance(join, b) - distance(line[i], b)) < 1e-6))).toBe(true);
      expect(rewards.some(r => r.sockets.some(s => s.open && s.x === path.at(-1)!.x && s.z === path.at(-1)!.z))).toBe(true);
    }
  }
});

test("approaching a dead end reveals only that room for the rest of the floor", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { rooms } = generateFloor(11, 0, 1);
  const { scene, updateSecrets } = createScene(engine, rooms[0], rooms.slice(1));
  const floors = scene.meshes.filter(m => m.name === "ground");
  const hidden = rooms.filter(r => r.initialLoot);
  expect(hidden).toHaveLength(2);
  expect(floors.filter(m => !m.isEnabled())).toHaveLength(2);
  const door = hidden[0].sockets.find(s => s.open)!;
  updateSecrets(door.entry, rooms[0]);
  updateSecrets(rooms[0].playerSpawn, rooms[0]);
  expect(floors[rooms.indexOf(hidden[0])].isEnabled()).toBe(true);
  expect(floors[rooms.indexOf(hidden[1])].isEnabled()).toBe(false);
  expect(scene.getMeshByName("route-trace")).toBeNull();
  const colors = floors[0].getVerticesData("color")!;
  expect(new Set(colors.filter((_, i) => i % 4 === 0)).size).toBe(2);
  expect(scene.getMeshByName("service-trace")).toBeNull();
  scene.render();
});

test("wall-sized route plates share edges even through diagonal corners and boundary doors", () => {
  const room = { ...testRoom, width: 13, depth: 13, origin: { x: 20, z: -10 } };
  const path = [{ x: 13.5, z: -16.5 }, { x: 26.5, z: -3.5 }];
  for (const points of [path, [...path].reverse()]) {
    const tiles = [...routePanels(room, points)];
    expect(tiles).toHaveLength(9);
    expect(tiles).toContain(0);
    expect(tiles).toContain(24);
    for (let i = 1; i < tiles.length; i++) {
      const a = tiles[i-1], b = tiles[i];
      expect(Math.abs(a % 5 - b % 5) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5))).toBe(1);
    }
  }
});

test("light panels span exactly the same opening on both sides of all doors", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  for (const seed of [3, 11, 42, 1234]) for (const floor of [0, 1]) {
    const { rooms } = generateFloor(seed, floor);
    const { scene } = createScene(engine, rooms[0], rooms.slice(1));
    const grounds = scene.meshes.filter(m => m.name === "ground");
    for (const room of rooms) {
      const ground = grounds[rooms.indexOf(room)];
      const positions = ground.getVerticesData("position")!;
      const colors = ground.getVerticesData("color")!;
      for (const door of room.sockets.filter(s => s.open)) {

        const alongX = door.facing === "north" || door.facing === "south";
        const edges: number[] = [];
        for (let v = 0; v < positions.length / 3; v++) {
          if (colors[v * 4] < .4) continue;
          const x = ground.position.x + positions[3 * v];
          const z = ground.position.z + positions[3 * v + 2];
          if (alongX ? z === door.z : x === door.x) edges.push(alongX ? x : z);
        }
        const center = alongX ? door.x : door.z;
        expect(edges.sort((a, b) => a - b), JSON.stringify({seed,floor,door,room:room.id})).toEqual([center - door.width / 2, center + door.width / 2]);
      }
    }
    scene.dispose();
  }
});

test("seed 1234 first encounter uses floor panels for the side route", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { rooms } = generateFloor(1234, 0);
  const { scene } = createScene(engine, rooms[0], rooms.slice(1));
  const room = rooms[1];
  const door = room.sockets.find(s => s.open && rooms.some(r => r.initialLoot &&
    r.sockets.some(other => other.open && distance(other, s) === 0)));
  expect(door).toBeDefined();
  expect(scene.getMeshByName("service-trace")).toBeNull();
  const { main, branches } = floorTrails(rooms);
  const trunk = routePanels(room, main.get(room)!);
  const branch = [...routePanels(room, branches.get(room)!)];
  expect(trunk.has(branch[0])).toBe(true);
  expect(branch.some(tile => !trunk.has(tile))).toBe(true);
  const colors = scene.meshes.filter(m => m.name === "ground")[1].getVerticesData("color")!;
  for (const tile of branch) expect(colors[tile * 16]).toBeCloseTo(.44);
});
