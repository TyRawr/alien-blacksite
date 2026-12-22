import { rifleEncounter } from "./test-kit";
import { testCover } from "../physics/test-movement";
import { expect, test, vi } from "vitest";
import { createMovement } from "../physics/movement";
import { createEnemies, rangedCrawler } from "./enemies";
import { createEnemyShots } from "./enemy-shots";
import { createFacility } from "./facility";
import { createPlayer } from "./player";
import { tickSeconds } from "./time";

const idle = { right: 0, up: 0 };
const no = () => false;

function combat() {
  const [entry, room, final] = createFacility();
  const death = vi.fn();
  const game = rifleEncounter(entry, death, [room, final]);
  game.player.position = { x: 9, z: 0 };
  game.advance(tickSeconds, idle, no);
  const [shooter] = game.enemies;
  return { game, shooter, death };
}

test.for([
  ["grounded", -1, 35], ["early", 2, 35], ["on release", 46, 0], ["timed", 55, 0], ["late", 90, 35],
] as const)("Combat opener against a %s player", ([, jumpTick, damage], { onTestFinished }) => {
  const { game, shooter } = combat();
  onTestFinished(game.dispose);
  expect([...game.enemies].filter(e => e.definition.projectile)).toEqual([shooter]);
  expect(shooter.state).toBe("AttackWindup");
  for (let tick = 1; tick <= 110; tick++) {
    game.advance(tickSeconds, idle, no, no, () => tick === jumpTick);
    if (tick === 44) expect(game.enemyShots.size).toBe(0);
    if (tick === 45) {
      expect(shooter.state).toBe("AttackRecovery");
      expect(game.enemyShots.size).toBe(1);
      expect([...game.enemyShots][0].height).toBeCloseTo(0.45);
    }
    if (tick === 95 && jumpTick === 90) expect(game.player.grounded).toBe(false);
  }
  expect(game.player.health).toBe(100 - damage);
  expect(game.stats.damageTaken).toBe(damage);
  expect(game.stats.shotsFired).toBe(0);
  expect(game.stats.hits).toBe(0);
  expect(game.enemyShots.size).toBe(0);
});

test("pause freezes flight, lethal impact ends play once and reset clears flight", ({ onTestFinished }) => {
  const { game, death } = combat();
  onTestFinished(game.dispose);
  game.advance(1, idle, no);
  const [shot] = game.enemyShots;
  const before = structuredClone(shot);
  game.setPaused(true);
  game.advance(5, idle, no);
  expect(shot).toEqual(before);
  game.setPaused(false);
  game.player.health = 4;
  game.advance(1, idle, no);
  expect(game.state).toBe("Defeated");
  expect(game.stats.damageTaken).toBe(4);
  game.advance(1, idle, no);
  expect(death).toHaveBeenCalledTimes(1);
  game.reset();
  game.player.position = { x: 9, z: 0 };
  game.advance(1, idle, no);
  expect(game.enemyShots.size).toBe(1);
  game.reset();
  expect(game.enemyShots.size).toBe(0);
  expect(game.stats.damageTaken).toBe(0);
});

test("a lethal player hit cancels a pending ranged shot", ({ onTestFinished }) => {
  const { game, shooter } = combat();
  onTestFinished(game.dispose);
  shooter.health = 25;
  shooter.position = { x: 9.7, z: 0 };
  shooter.attackRemaining = tickSeconds;
  game.player.aim = { x: 1, z: 0 };
  game.advance(tickSeconds, idle, () => true);
  expect(shooter.state).toBe("Dead");
  expect(game.deathSounds).toEqual(["spitter"]);
  expect(game.enemyShots.size).toBe(0);
});

test.for([false, true])("a swept low shot respects gate locked=%s", (locked, { onTestFinished }) => {
  const rooms = createFacility();
  const motion = createMovement(rooms);
  onTestFinished(motion.dispose);
  motion.step();
  const shots = createEnemyShots(motion.castCover);
  const [shooter] = createEnemies([{ x: 10, z: 0 }], rangedCrawler).active;
  const player = createPlayer({ x: 7, z: 0 });
  shots.launch(shooter, player);
  motion.setLocked(rooms[1], locked);
  for (let i = 0; i < 40; i++) shots.step(player, player.position, tickSeconds);
  expect(player.health).toBe(locked ? 100 : 65);
  expect(shots.active.size).toBe(0);
});

test("a miss keeps its initial course and expires", () => {
  const shots = createEnemyShots(testCover([]));
  // Leave 13 units of clear travel before the perimeter.
  const [shooter] = createEnemies([{ x: -5, z: 0 }], rangedCrawler).active;
  const player = createPlayer({ x: 5, z: 0 });
  shots.launch(shooter, player);
  player.position.z = 2;
  for (let i = 0; i < 119; i++) shots.step(player, player.position, tickSeconds);
  expect([...shots.active][0].position.z).toBe(0);
  shots.step(player, player.position, tickSeconds);
  expect(shots.active.size).toBe(0);
  expect(player.health).toBe(100);
});

test("a thin wall stops a fast shot before a player in the same tick", () => {
  const shots = createEnemyShots(testCover([{ x: 1, z: 0, width: 0.01, depth: 2, height: 1 }]));
  const [shooter] = createEnemies([{ x: 0, z: 0 }], {
    ...rangedCrawler, projectile: { height: 0.6, speed: 180, lifetime: 1 },
  }).active;
  const player = createPlayer({ x: 2, z: 0 });
  shots.launch(shooter, player);
  shots.step(player, player.position, tickSeconds);
  expect(shots.active.size).toBe(0);
  expect(player.health).toBe(100);
});

test("a moving capsule crossing the shot between samples still takes damage", () => {
  const shots = createEnemyShots(testCover([]));
  const [shooter] = createEnemies([{ x: 0, z: 0 }], {
    ...rangedCrawler, projectile: { height: 0.45, speed: 120, lifetime: 1 },
  }).active;
  const player = createPlayer({ x: 1, z: 0 });
  shots.launch(shooter, player);
  player.position.z = 1;
  shots.step(player, { x: 1, z: -1 }, tickSeconds);
  expect(player.health).toBe(65);
  expect(shots.active.size).toBe(0);
});

test("cover reached during windup cancels release and starts recovery", ({ onTestFinished }) => {
  const { game, shooter } = combat();
  onTestFinished(game.dispose);
  // The western vertical obstacle lies between the new position and shooter.
  game.player.position = { x: 14.5, z: -4.2 };
  game.advance(rangedCrawler.windupSeconds, idle, no);
  expect(shooter.state).toBe("AttackRecovery");
  expect(game.enemyShots.size).toBe(0);
});

test("the third direct Spitter hit kills a full-health unarmored player", () => {
  const shots = createEnemyShots(testCover([]));
  const [shooter] = createEnemies([{ x: 0, z: 0 }], rangedCrawler).active;
  const player = createPlayer({ x: 3, z: 0 });
  expect(player.armor).toBe(0);
  expect(player.health).toBe(100);
  for (const remaining of [65, 30, 0]) {
    shots.launch(shooter, player);
    for (let i = 0; i < 30; i++) shots.step(player, player.position, tickSeconds);
    expect(player.health).toBe(remaining);
  }
});

test("a shot can finish passing through after the dash and hit on a new crossing", () => {
  const shots = createEnemyShots(testCover([]));
  const [shooter] = createEnemies([{ x: 0, z: 0 }], rangedCrawler).active;
  const player = createPlayer({ x: .5, z: 0 });
  shots.launch(shooter, player);
  const [shot] = shots.active;
  player.invulnerable = true;
  shots.step(player, player.position, tickSeconds);
  player.invulnerable = false;
  for (let i = 0; i < 10; i++) shots.step(player, player.position, tickSeconds);
  expect(shots.active.has(shot)).toBe(true);
  expect(shot.position.x).toBeGreaterThan(player.position.x + player.radius);
  expect(player.health).toBe(100);
  shots.step(player, { ...player.position }, tickSeconds);
  const previous = { ...player.position };
  player.position.x = shot.position.x + 1;
  shots.step(player, previous, tickSeconds);
  expect(player.health).toBe(65);
  expect(shots.active.size).toBe(0);
});

test("a shot passing through a dash still hits cover behind the player in the same tick", () => {
  const shots = createEnemyShots(testCover([{ x: 2, z: 0, width: .1, depth: 2, height: 1 }]));
  const [shooter] = createEnemies([{ x: 0, z: 0 }], {
    ...rangedCrawler, projectile: { height: .6, speed: 180, lifetime: 1 },
  }).active;
  const player = createPlayer({ x: 1, z: 0 });
  player.invulnerable = true;
  shots.launch(shooter, player);
  shots.step(player, player.position, tickSeconds);
  expect(shots.active.size).toBe(0);
  expect(player.health).toBe(100);
});
