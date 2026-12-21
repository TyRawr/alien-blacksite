import { expect, test } from "vitest";
import { canOccupy, segmentBlocked, roomSolids } from "./collision";
import { createEncounter } from "./encounter";
import { crawler } from "./enemies";
import { createNavigation } from "./navigation";
import { alignedOrigin, combatTemplate, instantiateRoom, type RoomTemplate } from "./room";
import { templates } from "./templates";
import { validateTemplate } from "./validate-room";

test("three unique layouts retain the original combat room", () => {
  expect(templates.map(t => t.id)).toEqual(["entry", "combat", "final"]);
  expect(new Set(templates.map(t => JSON.stringify(t.obstacles))).size).toBe(3);
  expect(combatTemplate.playerSpawn).toEqual({ x: 7, z: -7 });
});

test.each(templates)("$id validates and supports translated navigation and restart", template => {
  validateTemplate(template);
  const origin = { x: 48, z: -32 };
  const room = instantiateRoom(template, origin);
  const solids = roomSolids(room);
  const nav = createNavigation(room, solids, crawler.radius);
  const game = createEncounter(room, () => {});
  expect(game.player.position).toEqual(room.playerSpawn);
  game.advance(1 / 60, { right: 0, up: 0 }, () => false);
  expect([...game.enemies].map(e => e.previous)).toEqual(room.enemySpawns.slice(0, template.encounter?.waves[0].quantity));
  for (const enemy of game.enemies) {
    expect(canOccupy(enemy.position, crawler.radius, solids)).toBe(true);
    expect(nav.route(enemy.position, game.player.position).length).toBeGreaterThan(0);
  }
  game.advance(0.1, { right: 1, up: 0 }, () => false);
  game.reset();
  expect(game.player.position).toEqual(room.playerSpawn);
});

test("translation copies every nested position and gate state", () => {
  const entry = { ...templates[0], enemySpawns: [{ x: 5, z: 4 }] };
  const a = instantiateRoom(entry, { x: 10, z: -3 });
  const b = instantiateRoom(entry);
  expect(a.obstacles[0]).toMatchObject({ x: 8, z: -1 });
  expect(a.sockets[0]).toMatchObject({ x: 18, z: -3, entry: { x: 16, z: -3 } });
  expect(a.lootSpawns).toEqual([{ x: 5, z: 1 }]);
  expect(a.playerSpawn).toEqual({ x: 4, z: -7 });
  expect(a.enemySpawns[0]).toEqual({ x: 15, z: 1 });
  a.sockets[0].open = true;
  a.sockets[0].entry.x = 0;
  a.obstacles[0].x = 0;
  a.enemySpawns[0].z = 0;
  expect(b).toEqual(instantiateRoom(entry));
  expect(b.sockets[0].open).toBe(false);
  expect(b.sockets[0].entry.x).toBe(6);
  expect(b.obstacles[0].x).toBe(-2);
  expect(b.enemySpawns[0].z).toBe(4);
});

test("opposite doors align and only open gates permit passage", () => {
  const a = instantiateRoom(templates[0], { x: 3, z: 7 });
  const east = a.sockets[0];
  const b = instantiateRoom(combatTemplate, alignedOrigin(east, combatTemplate.sockets[0]));
  const west = b.sockets[0];
  expect([west.x, west.z]).toEqual([east.x, east.z]);
  expect(segmentBlocked(east.entry, west.entry, roomSolids(a))).toBe(true);
  east.open = west.open = true;
  const solids = [...roomSolids(a), ...roomSolids(b)];
  expect(segmentBlocked(east.entry, west.entry, solids)).toBe(false);
  expect(canOccupy(east, 0.45, solids)).toBe(true);
  expect(canOccupy({ x: east.x, z: east.z + 1.4 }, 0.45, solids)).toBe(false);
  expect(() => alignedOrigin(east, east)).toThrow();
  expect(() => alignedOrigin(east, { ...west, width: 2 })).toThrow();
});

const door = combatTemplate.sockets[0];
const invalid: [string, Partial<RoomTemplate>][] = [
  ["zero width", { width: 0 }],
  ["non-finite depth", { depth: Infinity }],
  ["oversized walls", { wallThickness: 10 }],
  ["overlapping blocks", { obstacles: [combatTemplate.obstacles[0], combatTemplate.obstacles[0]] }],
  ["blocked player", { playerSpawn: { x: -5, z: -3 } }],
  ["outside enemy", { enemySpawns: [{ x: 12, z: 0 }] }],
  ["duplicate spawns", { enemySpawns: [combatTemplate.playerSpawn] }],
  ["blocked loot", { lootSpawns: [{ x: 4, z: 2 }] }],
  ["wrong orientation", { sockets: [{ ...door, facing: "east" }] }],
  ["off-boundary door", { sockets: [{ ...door, x: -9 }] }],
  ["narrow door", { sockets: [{ ...door, width: 0.8 }] }],
  ["overlapping sockets", { sockets: [door, door] }],
  ["blocked entry", { sockets: [{ ...door, entry: { x: -5, z: -3 } }] }],
  ["disconnected spawns", { obstacles: [{ x: 0, z: 0, width: 1, depth: 19, height: 1 }] }],
];
test.each(invalid)("rejects %s", (_, patch) => {
  expect(() => validateTemplate({ ...combatTemplate, ...patch })).toThrow();
});

test("traversal surfaces preserve ground routes, headroom and walkable slopes", () => {
  const entry = templates[0];
  const ramp = entry.surfaces![0];
  for (const patch of [{ x: -2 }, { height: 1 }, { width: 0.5 }, { x: 6, z: 0 },
    { x: -6, z: -4 }, { z: 7 }]) {
    expect(() => validateTemplate({ ...entry, surfaces: [{ ...ramp, ...patch }] })).toThrow();
  }
});

test("walkable cabinets require space for a full jump", () => {
  const obstacles = combatTemplate.obstacles.map(block => ({ ...block, height: 1 }));
  expect(() => validateTemplate({ ...combatTemplate, obstacles })).toThrow(/jump clearance/);
});
