import { testMovement } from "../physics/test-movement";
import { expect, test, vi } from "vitest";
import { stepAttacks } from "./attacks";
import { canOccupy, roomSolids } from "./collision";
import { crawler, createEnemies } from "./enemies";
import { createNavigation, distance } from "./navigation";
import { aimAt, createPlayer } from "./player";
import { createProjectiles } from "./projectiles";
import { pursue } from "./pursuit";
import { testRoom } from "./room";

const dt = 1 / 60;

test("a distant projectile alerts only its victim, who follows around cover", () => {
  const player = createPlayer(testRoom.playerSpawn);
  const enemies = createEnemies(testRoom.enemySpawns);
  const [other, target, neighbor] = enemies.active;
  const solids = roomSolids(testRoom);
  const { moveEnemy, castCover } = testMovement(testRoom);
  const nav = createNavigation(testRoom, solids, crawler.radius);
  const shots = createProjectiles(undefined, undefined, castCover, enemies);
  expect(distance(player.position, target.position)).toBeGreaterThan(crawler.detectionRadius);
  pursue(enemies.active, player.position, dt, nav, moveEnemy);
  expect(target.state).toBe("Idle");

  aimAt(player, target.position);
  shots.step(player, true, dt);
  for (let i = 0; i < 30; i++) shots.step(player, false, dt);
  expect(target.health).toBe(75);
  expect(target.state).toBe("Pursue");
  expect([other.state, neighbor.state]).toEqual(["Idle", "Idle"]);

  player.position.x = 9;
  const before = distance(player.position, target.position);
  for (let i = 0; i < 30; i++) pursue(enemies.active, player.position, dt, nav, moveEnemy);
  expect(distance(player.position, target.position)).toBeLessThan(before);
  expect(distance(player.position, target.position)).toBeGreaterThan(crawler.detectionRadius);

  player.position = { x: 0, z: 0 };
  expect(nav.clear(target.position, player.position)).toBe(false);
  const hit = vi.fn();
  for (let i = 0; i < 360 && target.state !== "AttackRecovery"; i++) {
    pursue(enemies.active, player.position, dt, nav, moveEnemy);
    stepAttacks(enemies.active, player, castCover, dt, hit);
    expect(canOccupy(target.position, crawler.radius, solids)).toBe(true);
  }
  expect(hit).toHaveBeenCalledWith({ enemyId: target.id, damage: crawler.attackDamage });
});

test("only positive player damage provokes pursuit, and a fresh encounter starts idle", () => {
  const enemies = createEnemies(testRoom.enemySpawns);
  const [enemy] = enemies.active;
  enemies.damage(enemy, 5, "environment");
  enemies.damage(enemy, 0, "player");
  expect(enemy.health).toBe(95);
  expect(enemy.state).toBe("Idle");
  enemies.damage(enemy, 5, "player");
  expect(enemy.state).toBe("Pursue");
  const [fresh] = createEnemies(testRoom.enemySpawns).active;
  expect(fresh.state).toBe("Idle");
  expect(fresh.health).toBe(crawler.maxHealth);
});

test("lethal player damage goes straight to death and later hits are ignored", () => {
  const enemies = createEnemies(testRoom.enemySpawns);
  const [enemy] = enemies.active;
  enemies.damage(enemy, enemy.health, "player");
  expect(enemy.state).toBe("Dead");
  enemies.damage(enemy, 1, "player");
  expect(enemy.state).toBe("Dead");
  expect(enemies.active.has(enemy)).toBe(false);
});

test("repeated player hits preserve windup and recovery deadlines", () => {
  const enemies = createEnemies([{ x: 1, z: 0 }]);
  const [enemy] = enemies.active;
  const player = createPlayer({ x: 0, z: 0 });
  const hit = vi.fn();
  const { castCover } = testMovement();
  enemies.damage(enemy, 1, "player");
  stepAttacks(enemies.active, player, castCover, dt, hit);
  for (const [state, duration] of [
    ["AttackWindup", crawler.windupSeconds],
    ["AttackRecovery", crawler.recoverySeconds],
  ] as const) {
    for (let i = 0; i < 2; i++) {
      const remaining = enemy.attackRemaining;
      enemies.damage(enemy, 1, "player");
      expect(enemy.state).toBe(state);
      expect(enemy.attackRemaining).toBe(remaining);
      stepAttacks(enemies.active, player, castCover, duration / 2, hit);
    }
  }
  expect(hit).toHaveBeenCalledTimes(1);
  expect(enemy.state).toBe("AttackWindup");
});
