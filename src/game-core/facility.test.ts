import { rifleEncounter } from "./test-kit";
import { expect, test } from "vitest";
import { canOccupy, segmentBlocked, roomSolids } from "./collision";
import { createFacility, roomAt } from "./facility";
import { aimAt, damagePlayer } from "./player";

const dt = 1 / 60;
const east = { right: 1, up: -1 };
const west = { right: -1, up: 1 };
const north = { right: 1, up: 1 };
const south = { right: -1, up: -1 };
const idle = { right: 0, up: 0 };
const no = () => false;

function setup() {
  const [entry, combat, final] = createFacility();
  // Isolate open-door traversal and cross-room AI from scripted lockdowns.
  entry.enemySpawns = [{ x: 5, z: 4 }, { x: 5, z: -4 }];
  for (const room of [combat, final]) {
    room.enemySpawns = room.enemySpawns.slice(0, room.encounter!.waves[0].quantity);
    room.encounter = undefined;
  }
  const game = rifleEncounter(entry, no, [combat, final]);
  return { entry, combat, final, game };
}

test("three distinct floors meet only at boundaries with aligned open portals", () => {
  const rooms = createFacility();
  const solids = rooms.flatMap(roomSolids);
  expect(rooms.map(r => r.id)).toEqual(["entry", "combat", "final"]);
  expect(new Set(rooms.map(r => r.instanceId)).size).toBe(3);
  for (const [i, a] of rooms.entries()) {
    for (const b of rooms.slice(i + 1)) {
      expect(b.origin.x - a.origin.x).toBeGreaterThanOrEqual((a.width + b.width) / 2);
    }
    const next = rooms[i + 1];
    if (!next) break;
    const exit = a.sockets.find(s => s.facing === "east")!;
    const entrance = next.sockets.find(s => s.facing === "west")!;
    expect(exit).toMatchObject({ x: entrance.x, z: entrance.z, width: entrance.width, open: true });
    expect(entrance.open).toBe(true);
    expect(segmentBlocked(exit.entry, entrance.entry, solids)).toBe(false);
    expect(canOccupy(exit, 0.45, solids)).toBe(true);
    expect(roomAt(rooms, exit, a)).toBe(a);
    expect(roomAt(rooms, exit, next)).toBe(next);
  }
});

test("walk the full route in both directions without teleports or duplicate spawns", () => {
  const { entry, combat, final, game } = setup();
  // Keep attacks and pursuit active while isolating the round trip from damage tuning.
  game.player.armor = 20;
  const walk = (direction: typeof east, units: number) => game.advance(units / 5, direction, no);
  expect(game.currentRoom).toBe(entry);
  expect(game.enemies.size).toBe(2);
  walk(east, 11);
  walk(north, 4);
  walk(east, 13);
  expect(game.player.position.x).toBeCloseTo(18);
  expect(game.currentRoom).toBe(combat);
  expect(game.enemies.size).toBe(5);
  walk(south, 4);
  walk(east, 12);
  expect(game.currentRoom).toBe(final);
  expect(game.player.position.x).toBeCloseTo(30);
  expect(game.enemies.size).toBe(9);
  const survivors = [...game.enemies];
  expect(new Set(survivors.map(e => e.id)).size).toBe(9);
  walk(west, 12);
  walk(north, 4);
  walk(west, 13);
  expect(game.currentRoom).toBe(entry);
  expect(game.visitedRooms.size).toBe(3);
  expect([...game.enemies]).toEqual(survivors);
  walk(south, 4);
  walk(west, 20);
  expect(game.player.position.x).toBeCloseTo(-7.15);
});

test("the doorway preserves resources and pending reload, and restart clears visits", () => {
  const { entry, combat, game } = setup();
  game.player.position = { x: 7.9, z: 0 };
  damagePlayer(game.player, 20);
  game.advance(dt, idle, () => true);
  game.advance(dt, idle, no, () => true);
  game.setDash(true);
  game.advance(2 * dt, east, no);
  expect(game.currentRoom).toBe(combat);
  expect(game.player.health).toBe(80);
  expect(game.ammo.magazine).toBe(29);
  expect(game.ammo.reserve).toBe(120);
  expect(game.ammo.reloadRemaining).toBeCloseTo(1.8 - 2 * dt);
  expect(game.energy.active).toBe(true);
  expect(game.energy.current).toBeCloseTo(75);
  game.advance(10 * dt, idle, no);
  damagePlayer(game.player, 100);
  game.advance(dt, idle, no);
  game.reset();
  expect(game.currentRoom).toBe(entry);
  expect([...game.visitedRooms.keys()]).toEqual([entry.instanceId]);
  expect(game.enemies.size).toBe(2);
  expect(game.energy.current).toBe(100);
  expect(game.ammo.magazine).toBe(30);
  expect(game.shots.size).toBe(0);
});

test("a projectile through an open doorway hits a visited enemy and cleared rooms stay clear", () => {
  const { game, entry, combat } = setup();
  game.player.position = { x: 8.1, z: 0 };
  game.advance(dt, idle, no);
  const group = game.visitedRooms.get(combat.instanceId)!;
  for (const [i, enemy] of [...group].entries()) enemy.position = { x: 10 + i, z: 0 };
  game.advance(0.1, west, no);
  expect(game.currentRoom).toBe(entry);
  aimAt(game.player, { x: 15, z: 0 });
  game.advance(0.1, idle, () => true);
  expect([...group][0].health).toBe(75);
  game.advance(1.3, idle, () => true);
  expect(group.size).toBe(0);
  game.advance(0.2, east, no);
  expect(game.currentRoom).toBe(combat);
  expect(game.visitedRooms.get(combat.instanceId)).toBe(group);
  expect(game.enemies.size).toBe(2);
});

test("shots stop at destination cover and a closed seam prevents crossing", () => {
  const { game, entry } = setup();
  game.player.position = { x: 7, z: 0 };
  aimAt(game.player, { x: 25, z: 0 });
  game.advance(dt, idle, () => true);
  const [shot] = game.shots;
  game.advance(0.6, idle, no);
  expect(shot.position.x).toBeCloseTo(21);
  expect(game.shots.size).toBe(0);
  game.player.position = { x: 7, z: 3 };
  game.advance(0.5, east, () => true);
  expect(game.player.position.x).toBeCloseTo(7.15);
  expect(game.currentRoom).toBe(entry);
  expect(game.shots.size).toBe(0);
});

test("leaving during windup prevents cross-room melee and pursuit", () => {
  const { game, combat } = setup();
  const [enemy] = game.enemies;
  enemy.position = { x: 7, z: 0 };
  enemy.state = "AttackWindup";
  enemy.attackRemaining = dt;
  game.player.position = { x: 7.99, z: 0 };
  game.advance(dt, east, no);
  expect(game.currentRoom).toBe(combat);
  game.advance(1, idle, no);
  expect(game.player.health).toBe(100);
  expect(enemy.position).toEqual({ x: 7, z: 0 });
  expect(enemy.state).toBe("AttackRecovery");
});
