import { arrivalDelay } from "./waves";
import { rifleEncounter } from "./test-kit";
import { expect, test, vi } from "vitest";
import { canOccupy, roomSolids } from "./collision";
import { createFacility } from "./facility";
import { distance } from "./navigation";
import { aimAt, damagePlayer } from "./player";

const idle = { right: 0, up: 0 };
const dt = 1 / 60;
const no = () => false;

function setup() {
  const [entry, combat, final] = createFacility();
  const cleared = vi.fn();
  const game = rifleEncounter(entry, no, [combat, final], cleared);
  function enter(x: number, z = 0) {
    game.player.position = { x, z };
    game.advance(dt, idle, no);
  }
  function defeat(count: number) {
    const target = { x: game.player.position.x + 1.5, z: game.player.position.z };
    aimAt(game.player, target);
    for (const enemy of game.enemies) {
      enemy.position = { ...target };
      enemy.health = 25;
    }
    for (let i = 0; i < count; i++) {
      game.advance(0.1, idle, () => true);
    }
  }
  return { game, combat, final, enter, defeat, cleared };
}

test("entry is empty and a threshold retreat is safe before lockdown", () => {
  const { game, enter } = setup();
  expect(game.enemies.size).toBe(0);
  enter(8.4);
  expect(game.waveStatus?.phase).toBe("NotStarted");
  expect(game.barriers).toBeUndefined();
  game.advance(1, { right: -1, up: 1 }, no);
  expect(game.currentRoom.id).toBe("entry");
  enter(9);
  expect(game.barriers).toHaveLength(2);
  expect(canOccupy(game.player.position, game.player.radius, game.barriers!)).toBe(true);
  game.advance(0.5, { right: -1, up: 1 }, no);
  expect(game.player.position.x).toBeCloseTo(8.85);
  aimAt(game.player, { x: 6, z: 0 });
  game.advance(dt, idle, () => true);
  expect(game.shots.size).toBe(0);
  expect(game.enemies.size).toBe(2);
  expect(game.waveStatus?.remaining).toBe(3);
});

test("only the last kill starts the two-second delay, including pause and dashing", () => {
  const { game, enter, defeat } = setup();
  enter(10);
  defeat(2);
  game.advance(3, idle, no);
  expect(game.waveStatus).toMatchObject({ phase: "Active", wave: 1, remaining: 1 });
  defeat(1);
  expect(game.waveStatus?.phase).toBe("BetweenWaves");
  expect(game.barriers).toHaveLength(2);
  const remaining = game.waveStatus!.timer;
  expect(remaining).toBeCloseTo(2 - 4 * dt);
  game.setPaused(true);
  game.advance(10, idle, no);
  game.setPaused(false);
  game.setDash(true);
  game.advance(0.5, { right: 1, up: -1 }, no);
  expect(game.waveStatus!.timer).toBeCloseTo(remaining - 0.5);
  game.setDash(false);
  game.advance(remaining - 0.5 - dt, idle, no);
  expect(game.enemies.size).toBe(0);
  game.advance(dt, idle, no);
  expect(game.enemies.size).toBe(4);
  game.advance(arrivalDelay, idle, no);
  expect(game.enemies.size).toBe(5);
});

test("all five waves clear once, unlocking passage and preserving progress on return", () => {
  const { game, combat, final, enter, defeat, cleared } = setup();
  for (const [room, counts] of [[combat, [3, 5]], [final, [4, 6, 8]]] as const) {
    enter(room.origin.x - room.width / 2 + 2, room.sockets[0].z);
    for (const [index, count] of counts.entries()) {
      if (index) game.advance(2, idle, no);
      expect(game.waveStatus).toMatchObject({ phase: "Active", wave: index + 1, remaining: count });
      expect(game.enemies.size).toBe(count - Math.floor(count / 3));
      game.advance(arrivalDelay, idle, no);
      expect(game.enemies.size).toBe(count);
      for (const enemy of game.enemies) {
        expect(canOccupy(enemy.position, enemy.definition.radius, roomSolids(room))).toBe(true);
      }
      defeat(count);
    }
    expect(game.barriers).toBeUndefined();
    expect(game.waveStatus?.phase).toBe("Cleared");
    expect(game.waveStatus!.timer).toBeGreaterThan(0);
    game.advance(2, idle, no);
    expect(game.waveStatus!.timer).toBeCloseTo(0);
    game.advance(0.6, { right: -1, up: 1 }, no);
    expect(game.currentRoom).not.toBe(room);
    game.advance(0.6, { right: 1, up: -1 }, no);
    expect(game.waveStatus?.phase).toBe("Cleared");
    expect(game.enemies.size).toBe(0);
  }
  expect(cleared.mock.calls).toEqual([[combat], [final]]);
});

test("blocked, duplicate and occupied slots defer spawns until clear", () => {
  const { game, combat, enter } = setup();
  combat.enemySpawns = [combat.obstacles[0], { x: 120, z: 0 },
    { x: 10, z: 0 }, ...combat.enemySpawns.slice(0, 2), combat.enemySpawns[0]];
  enter(10);
  expect(game.enemies.size).toBe(2);
  expect(game.waveStatus?.remaining).toBe(3);
  game.advance(arrivalDelay, idle, no);
  enter(12.99);
  game.advance(dt, { right: 1, up: -1 }, no);
  expect(game.player.position.x).toBeGreaterThan(13);
  expect(game.enemies.size).toBe(2);
  enter(13);
  expect(game.enemies.size).toBe(3);
  for (const e of game.enemies) {
    expect(distance(e.previous, game.player.position)).toBeGreaterThanOrEqual(3);
    expect(canOccupy(e.position, e.definition.radius, roomSolids(combat))).toBe(true);
  }
});

test("a wave waits when every slot is too close and retries from the current player position", () => {
  const { game, combat, enter } = setup();
  combat.enemySpawns = [{ x: 10, z: 0 }, { x: 11, z: 0 }];
  enter(12, 1);
  expect(game.enemies.size).toBe(0);
  expect(game.waveStatus).toMatchObject({ phase: "Active", remaining: 3 });
  enter(13);
  expect(game.enemies.size).toBe(1);
  const [first] = game.enemies;
  expect(first.definition.projectile).toBeDefined();
  expect(first.previous.x).toBe(10);
  expect(game.waveStatus?.remaining).toBe(3);
});

test("defeat blocks pending spawns and restart discards gates, visits and progress", () => {
  const { game, enter, defeat } = setup();
  enter(10);
  game.advance(arrivalDelay, idle, no);
  defeat(3);
  damagePlayer(game.player, 100);
  game.advance(5, idle, no);
  expect(game.state).toBe("Defeated");
  expect(game.enemies.size).toBe(0);
  game.reset();
  expect(game.barriers).toBeUndefined();
  expect(game.waveStatus).toBeUndefined();
  expect(game.visitedRooms.size).toBe(1);
  enter(10);
  expect(game.waveStatus).toMatchObject({ phase: "Active", wave: 1, remaining: 3 });
});

test("dash clears the interpolated doorway before lockdown and cannot cross a closed gate", () => {
  const { game, enter } = setup();
  enter(8.75);
  game.setDash(true);
  game.advance(dt, { right: 1, up: -1 }, no);
  expect(game.barriers).toBeUndefined();
  game.advance(dt, { right: 1, up: -1 }, no);
  expect(game.barriers).toHaveLength(2);
  expect(canOccupy(game.previous, game.player.radius, game.barriers!)).toBe(true);
  game.advance(1, { right: -1, up: 1 }, no);
  expect(game.player.position.x).toBeCloseTo(8.85);
  expect(game.energy.active).toBe(false);
});

test("a Crawler at the clearance boundary stays in place while materializing", ({ onTestFinished }) => {
  const { game, combat, enter } = setup();
  onTestFinished(game.dispose);
  combat.enemySpawns = [{ x: 10, z: 0 }];
  combat.encounter = { ...combat.encounter!, waves: [{ archetype: combat.encounter!.waves[0].archetype, quantity: 1 }] };
  enter(13);
  const [enemy] = game.enemies;
  game.advance(40 * dt, idle, no);
  expect(enemy.position.x).toBeCloseTo(10);
  expect(enemy.state).toBe("Idle");
  game.advance(dt, idle, no);
  expect(enemy.position.x).toBeGreaterThan(10);
});

test("a third enemy waits 0.6 seconds even if both early arrivals die", ({ onTestFinished }) => {
  const { game, enter } = setup();
  onTestFinished(game.dispose);
  enter(10);
  expect(game.enemies.size).toBe(2);
  expect(game.waveStatus?.remaining).toBe(3);
  for (const enemy of game.enemies) {
    game.shots.add({ position: { ...enemy.position }, previous: { ...enemy.position },
      velocity: { x: 1, z: 0 }, height: .9, remaining: 1, damage: 100 });
  }
  game.advance(.6 - dt, idle, no);
  expect(game.enemies.size).toBe(0);
  expect(game.waveStatus).toMatchObject({ phase: "Active", remaining: 1 });
  game.advance(dt, idle, no);
  expect(game.enemies.size).toBe(1);
});
