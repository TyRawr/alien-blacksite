import { testCover, testMovement } from "../physics/test-movement";
import { expect, test, vi } from "vitest";
import { stepAttacks } from "./attacks";
import { createEnemies, crawler, rangedCrawler } from "./enemies";
import { aimAt, createPlayer, damagePlayer, movePlayer } from "./player";
import { createProjectiles } from "./projectiles";
import { pursue } from "./pursuit";
import { createNavigation } from "./navigation";
import { testRoom } from "./room";

const dt = 1 / 60;
const wall = { x: 0.5, z: 0, width: 0.1, depth: 2, height: 1 };
function setup(definition = crawler, spawns = [{ x: 1, z: 0 }]) {
  const player = createPlayer({ x: 0, z: 0 });
  const enemies = createEnemies(spawns, definition);
  const [enemy] = enemies.active;
  enemy.state = "Pursue";
  const hit = vi.fn(({ damage }: { damage: number }) => damagePlayer(player, damage));
  const motion = testMovement();
  function step(seconds = dt, cover = motion.castCover) {
    return stepAttacks(enemies.active, player, cover, seconds, hit);
  }
  return { player, enemies, enemy, step, hit, motion };
}

test("range and clear sight are required to begin windup", () => {
  const { player, enemy, step } = setup();
  player.position.x = -0.3;
  step();
  expect(enemy.state).toBe("Pursue");
  player.position.x = 0;
  step(dt, testCover([wall]));
  expect(enemy.state).toBe("Pursue");
  step();
  expect(enemy.state).toBe("AttackWindup");
});

test("approach stops during windup and each attempt waits for full recovery", () => {
  const { player, enemy, enemies, step, hit, motion } = setup();
  const nav = createNavigation(testRoom, [], crawler.radius);
  enemy.position.x = 2;
  enemy.state = "Idle";
  function tick() {
    pursue(enemies.active, player.position, dt, nav, motion.moveEnemy);
    step();
  }
  for (let i = 0; i < 14; i++) tick();
  expect(enemy.state).toBe("AttackWindup");
  const start = enemy.position.x;
  for (let i = 0; i < 23; i++) tick();
  expect(enemy.position.x).toBe(start);
  expect(player.health).toBe(100);
  tick();
  expect(player.health).toBe(80);
  expect(hit).toHaveBeenCalledWith({ enemyId: enemy.id, damage: 20 });
  for (let i = 0; i < 47; i++) tick();
  expect(enemy.state).toBe("AttackRecovery");
  tick();
  expect(enemy.state).toBe("AttackWindup");
  expect(hit).toHaveBeenCalledTimes(1);
  for (let i = 0; i < 24; i++) tick();
  expect(player.health).toBe(60);
});

test.each(["distance", "cover"])("rechecks %s before damage and recovers after missing", reason => {
  const { player, enemy, step, hit } = setup();
  step();
  if (reason === "distance") player.position.x = -2;
  step(0.4, reason === "cover" ? testCover([wall]) : undefined);
  expect(hit).not.toHaveBeenCalled();
  expect(enemy.state).toBe("AttackRecovery");
  player.position.x = -2;
  step(0.8);
  expect(enemy.state).toBe("Pursue");
});

test("a lethal hit cancels a pending attack", () => {
  const { enemies, enemy, step, hit } = setup();
  step();
  step(0.39);
  enemies.damage(enemy, 100);
  step();
  expect(enemy.state).toBe("Dead");
  expect(enemy.attackRemaining).toBe(0);
  expect(hit).not.toHaveBeenCalled();
});

test("independent timers respect enemy time and configured damage", () => {
  const { enemies, player, step, hit } = setup(
    { ...crawler, windupSeconds: 0.2, attackDamage: 7 },
    [{ x: 1, z: 0 }, { x: -1, z: 0 }],
  );
  step();
  step(0.1);
  const [, second] = enemies.active;
  second.state = "Pursue";
  step(0.05);
  step(0);
  expect(hit).not.toHaveBeenCalled();
  step(0.05);
  expect(player.health).toBe(93);
  step(0.15);
  expect(player.health).toBe(86);
  expect(hit).toHaveBeenCalledTimes(2);
});

test("zero health prevents damage, movement, aim and new shots", () => {
  const { player, step, hit } = setup();
  step();
  damagePlayer(player, -1);
  expect(player.health).toBe(100);
  damagePlayer(player, 150);
  damagePlayer(player, 10);
  step(0.4);
  expect(hit).not.toHaveBeenCalled();
  expect(player.health).toBe(0);
  const before = structuredClone(player);
  movePlayer(player, { right: 1, up: 0 }, 1, testMovement().movePlayer);
  aimAt(player, { x: 2, z: 0 });
  const shots = createProjectiles();
  shots.step(player, true, dt);
  expect(shots.active.size).toBe(0);
  expect(player).toEqual(before);
});

test("a ranged windup signals release only while the target is reachable", () => {
  for (const blocked of [true, false]) {
    const { step, enemy } = setup(rangedCrawler);
    expect(step()).toEqual({ swipe: false, spit: false });
    expect(enemy.state).toBe("AttackWindup");
    expect(step(rangedCrawler.windupSeconds, testCover(blocked ? [wall] : []))).toEqual({ swipe: false, spit: !blocked });
  }
});
