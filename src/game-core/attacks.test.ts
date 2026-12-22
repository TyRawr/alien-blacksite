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

test("a swipe steps half a unit along the committed direction without tracking a sidestep", () => {
  const { enemy, enemies, player, step, motion, hit } = setup();
  const nav = createNavigation(testRoom, [], crawler.radius);
  step();
  player.position.x = -1;
  step(crawler.windupSeconds);
  expect(hit).not.toHaveBeenCalled();
  player.position.z = 2;
  for (let i = 0; i < 10; i++) {
    pursue(enemies.active, player.position, dt, nav, motion.moveEnemy);
    step();
    if (i === 0) expect(enemy.position.x).toBeGreaterThan(.5);
  }
  expect(enemy.position.x).toBeCloseTo(.5);
  expect(enemy.position.z).toBeCloseTo(0);
  expect(enemy.swipeStep).toBeUndefined();
});

test("cover stops the swipe step and ranged attacks stay planted", () => {
  const nav = createNavigation(testRoom, [], crawler.radius);
  const blocked = testMovement({ ...testRoom, obstacles: [wall] });
  for (const config of [crawler, rangedCrawler]) {
    const { enemy, enemies, player, step } = setup(config);
    step();
    step(config.windupSeconds, blocked.castCover);
    pursue(enemies.active, player.position, .1, nav, blocked.moveEnemy);
    expect(enemy.position.x).toBeCloseTo(config.projectile ? 1 : .95, 2);
  }
});

test.each([
  [1, 0], [1.3, 1], [1.45, 2], [1.53, -1],
])("swipe at distance %s hits only on the expected tick (%s)", (distance, contact) => {
  const { enemy, enemies, player, step, motion, hit } = setup();
  const nav = createNavigation(testRoom, [], crawler.radius);
  step();
  player.position.x = 1 - distance;
  expect(step(crawler.windupSeconds).swipe).toBe(true);
  for (let i = 0; i <= 6; i++) {
    if (i) {
      pursue(enemies.active, player.position, dt, nav, motion.moveEnemy);
      expect(step().swipe).toBe(false);
    }
    expect(hit).toHaveBeenCalledTimes(contact >= 0 && i >= contact ? 1 : 0);
  }
  expect(enemy.state).toBe("AttackRecovery");
});

test.each(["cover", "dash"])("a moving swipe respects %s", defense => {
  const { enemies, player, step, motion, hit } = setup();
  const nav = createNavigation(testRoom, [], crawler.radius);
  step();
  player.position.x = -.3;
  step(crawler.windupSeconds);
  const cover = defense === "cover" ? testCover([wall]) : motion.castCover;
  for (let i = 0; i < 2; i++) {
    player.invulnerable = defense === "dash" && i === 0;
    pursue(enemies.active, player.position, dt, nav, motion.moveEnemy);
    step(dt, cover);
  }
  expect(hit).not.toHaveBeenCalled();
});
