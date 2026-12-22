import { rifleEncounter } from "./test-kit";
import { createFacility } from "./facility";
import { expect, test, vi } from "vitest";
import { createEncounter } from "./encounter";
import { aimAt, damagePlayer } from "./player";
import { testRoom } from "./room";

const idle = { right: 0, up: 0 };
const dt = 1 / 60;

test("a lethal tick stops the rest of the frame and emits death only once", () => {
  const death = vi.fn();
  const game = createEncounter(testRoom, death);
  const [attacker] = game.enemies;
  attacker.position = { x: 8, z: -7 };
  attacker.state = "AttackWindup";
  attacker.attackRemaining = dt;
  damagePlayer(game.player, 90);
  const fire = vi.fn(() => true);
  game.advance(1, idle, fire);
  expect(game.state).toBe("Defeated");
  expect(game.player.health).toBe(0);
  expect(fire).toHaveBeenCalledTimes(1);
  expect(game.shots.size).toBe(1);
  const frozen = structuredClone([game.player, game.enemies, game.shots]);
  for (let i = 0; i < 5; i++) {
    aimAt(game.player, { x: 9, z: 2 });
    game.advance(1, { right: 1, up: 0 }, fire);
  }
  expect([game.player, game.enemies, game.shots]).toEqual(frozen);
  expect(fire).toHaveBeenCalledTimes(1);
  expect(death).toHaveBeenCalledTimes(1);
});

test("five restarts restore fresh entities, input-independent timers and cooldowns", () => {
  const death = vi.fn();
  const game = createEncounter(testRoom, death);
  const initial = structuredClone([game.player, game.previous, game.enemies, game.shots]);
  for (let cycle = 1; cycle <= 5; cycle++) {
    aimAt(game.player, { x: 0, z: -7 });
    game.advance(dt / 2, idle, () => true);
    expect(game.shots.size).toBe(0);
    game.advance(dt, { right: 1, up: 0 }, () => true);
    expect(game.shots.size).toBe(1);
    const [first, second, third] = game.enemies;
    first.state = "Pursue";
    first.health = 25;
    first.position.x += 2;
    first.path.push({ x: 0, z: 0 });
    second.state = "AttackWindup";
    second.attackRemaining = 0.25;
    game.enemies.delete(third);
    damagePlayer(game.player, game.player.health);
    game.advance(dt, idle, () => false);
    expect(death).toHaveBeenCalledTimes(cycle);
    game.reset();
    expect(game.state).toBe("Playing");
    expect([game.player, game.previous, game.enemies, game.shots]).toEqual(initial);
  }
});

test("reload permits movement and aiming, cancels on death and resets on restart", () => {
  const game = rifleEncounter(testRoom, vi.fn());
  game.advance(dt, idle, () => true);
  game.advance(dt, idle, () => false, () => true);
  aimAt(game.player, { x: 9, z: -7 });
  game.advance(0.2, { up: 1, right: 0 }, () => true);
  expect(game.player.position).not.toEqual(testRoom.playerSpawn);
  expect(game.player.aim).toEqual({ x: 1, z: 0 });
  expect(game.ammo.reloadRemaining).toBeCloseTo(1.6);
  damagePlayer(game.player, 100);
  game.advance(dt, idle, () => false);
  expect(game.ammo).toEqual({ magazine: 29, reserve: 120, reloadRemaining: 0 });
  game.reset();
  expect(game.ammo).toEqual({ magazine: 30, reserve: 120, reloadRemaining: 0 });
});

test("an unvisited mandatory encounter blocks extraction even while on the pad", () => {
  const [entry, combat, final] = createFacility();
  const game = createEncounter(entry, vi.fn(), [combat, final]);
  expect(final.extraction).toEqual({ x: 49, z: -4, radius: 1.5 });
  game.player.position = { ...final.extraction! };
  game.advance(dt, idle, () => false);
  expect(game.extraction).toEqual({ inRange: true, unlocked: false });
  expect(game.extract()).toBe(false);
  expect(game.state).toBe("Playing");
});

test("defeat on an unlocked pad excludes victory and counts only actual lost HP", () => {
  const room = { ...testRoom, extraction: { ...testRoom.playerSpawn, radius: 1.5 } };
  const game = createEncounter(room, vi.fn());
  const [enemy] = game.enemies;
  enemy.position = { x: 8, z: -7 };
  enemy.state = "AttackWindup";
  enemy.attackRemaining = dt;
  game.player.health = 3;
  game.advance(1, idle, () => false);
  expect(game.state).toBe("Defeated");
  expect(game.extract()).toBe(false);
  expect(game.stats.damageTaken).toBe(3);
  expect(game.stats.elapsed).toBeCloseTo(dt);
});

test("active time excludes pauses, counts dashing at real speed and freezes on extraction", () => {
  const room = { ...testRoom, enemySpawns: [], extraction: { ...testRoom.playerSpawn, radius: 1.5 } };
  const game = createEncounter(room, vi.fn());
  game.advance(1, idle, () => false);
  game.setPaused(true);
  expect(game.extract()).toBe(false);
  game.advance(10, idle, () => true);
  game.setPaused(false);
  game.setDash(true);
  game.advance(1, { right: -1, up: 1 }, () => false);
  game.setDash(false);
  game.setDash(true);
  game.advance(1, { right: 1, up: -1 }, () => false);
  expect(game.stats.elapsed).toBeCloseTo(3);
  expect(game.stats.dashes).toBe(2);
  game.advance(dt, idle, () => true);
  expect(game.stats.shotsFired).toBe(1);
  expect(game.stats.hits).toBe(0);
  expect(game.shots.size).toBe(1);
  expect(game.extract()).toBe(true);
  expect(game.extract()).toBe(false);
  expect(game.energy.active).toBe(false);
  game.reset();
  expect(game.shots.size).toBe(0);
  expect(game.energy.held).toBe(false);
  expect(game.stats.elapsed).toBe(0);
});

test("a missed swipe signals once even with several simulation ticks per frame", () => {
  const game = createEncounter(testRoom, () => {});
  try {
    const [attacker] = game.enemies;
    attacker.state = "AttackWindup";
    attacker.attackRemaining = dt * 2;
    game.advance(dt, idle, () => false);
    expect(game.crawlerAttacked).toBe(false);
    game.advance(dt * 3, idle, () => false);
    expect(game.player.health).toBe(100);
    expect(game.crawlerAttacked).toBe(true);
    game.advance(dt, idle, () => false);
    expect(game.crawlerAttacked).toBe(false);
  } finally {
    game.dispose();
  }
});

test("each burn kill queues one splatter even across multiple ticks in a frame", ({ onTestFinished }) => {
  const game = createEncounter(testRoom, () => {});
  onTestFinished(game.dispose);
  const [first, second, survivor] = game.enemies;
  for (const enemy of [first, second, survivor]) {
    enemy.health = enemy === survivor ? 100 : 1;
    game.flames.burning.set(enemy, { stacks: 1, remaining: 2, next: enemy === first ? dt : 2*dt });
  }
  game.advance(3 * dt, idle, () => false);
  expect(game.deathSounds).toEqual(["crawler", "crawler"]);
  game.advance(dt, idle, () => false);
  expect(game.deathSounds).toEqual([]);
  game.reset();
  expect(game.deathSounds).toEqual([]);
});
