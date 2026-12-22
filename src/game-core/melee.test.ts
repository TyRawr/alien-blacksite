import { rifleEncounter } from "./test-kit";
import { expect, test } from "vitest";
import { strikeHits } from "../physics/hits";
import { createMovement } from "../physics/movement";
import { crawler, createEnemies, rangedCrawler } from "./enemies";
import { createFacility } from "./facility";
import { createMelee, halfArc, melee } from "./melee";
import { createPlayer, damagePlayer } from "./player";
import { testRoom } from "./room";
import { tickSeconds as dt } from "./time";

const idle = { right: 0, up: 0 };
const yes = () => true;
const no = () => false;
const clear = () => undefined;

function setup() {
  const game = rifleEncounter({ ...testRoom, enemySpawns: [{ x: 8, z: -7 }] }, no);
  game.player.aim = { x: 1, z: 0 };
  return game;
}

test("overlap includes hurtbox edges, excludes rear, distant and vertically separated bodies", () => {
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  const enemies = createEnemies([
    { x: 2.39, z: 0 }, { x: 2.41, z: 0 }, { x: 1, z: -1 },
    { x: 0, z: 1 }, { x: -1, z: 0 }, { x: 1, z: 0 },
  ]);
  const [near, , edge, , , high] = enemies.active;
  high.position.y = 1.8;
  const hits = strikeHits(player, [...enemies.active, near], clear, melee.range, halfArc);
  expect([...hits]).toEqual([near, edge]);
  player.position.y = 1.3;
  expect([...strikeHits(player, enemies.active, clear, melee.range, halfArc)]).toEqual([high]);
});

test("a group takes one hit each, aggro and radial knockback even without ammo or Energy", ({ onTestFinished }) => {
  const game = rifleEncounter({ ...testRoom, enemySpawns: [{ x: 8, z: -7 }, { x: 7, z: -8 }] }, no);
  onTestFinished(game.dispose);
  game.ammo.magazine = game.ammo.reserve = game.energy.current = 0;
  game.energy.delay = 1;
  game.advance(8 * dt, idle, yes, no, no, yes);
  expect([...game.enemies].map(e => e.health)).toEqual([100, 100]);
  expect(game.meleeSwing).toBe(false);
  expect(game.meleeHit).toBe(false);
  game.player.aim = { x: Math.SQRT1_2, z: -Math.SQRT1_2 };
  game.advance(dt, idle, yes);
  const [a, b] = game.enemies;
  expect(game.meleeSwing).toBe(true);
  expect(game.meleeHit).toBe(true);
  expect(a.position.x).toBeCloseTo(8.75);
  expect(b.position.z).toBeCloseTo(-8.75);
  game.advance(27 * dt, idle, yes, no, no, yes);
  expect([a.health, b.health]).toEqual([65, 65]);
  expect(game.meleeHit).toBe(false);
  expect(game.energy.current).toBe(0);
  expect(game.windingUp).toBe(false);
  game.advance(dt, idle, no, no, no, yes);
  expect(game.windingUp).toBe(true);
});

test("melee wins over firing and does not interrupt a reload or airborne movement", ({ onTestFinished }) => {
  const game = setup();
  onTestFinished(game.dispose);
  game.advance(36 * dt, idle, yes, no, no, yes);
  expect(game.stats.shotsFired).toBe(0);
  game.advance(dt, idle, yes);
  expect(game.stats.shotsFired).toBe(1);
  game.advance(dt, idle, no, yes);
  game.setDash(true);
  game.advance(9 * dt, { right: 1, up: -1 }, no, no, yes, yes);
  expect(game.ammo.reloadRemaining).toBeCloseTo(1.8 - 9 * dt);
  expect(game.energy.active).toBe(true);
  expect(game.meleeArc?.position.y).toBeGreaterThan(0);
  expect(game.meleeArc?.position.x).toBeGreaterThan(8);
});

test("a prior bullet delays the strike until a tick without firearm damage", ({ onTestFinished }) => {
  const game = setup();
  onTestFinished(game.dispose);
  const [target] = game.enemies;
  game.shots.add({ position: { x: 3.2, z: -7 }, previous: { x: 3.2, z: -7 },
    velocity: { x: 30, z: 0 }, height: 0.9, remaining: 1, damage: 25 });
  game.advance(9 * dt, idle, no, no, no, yes);
  expect(target.health).toBe(75);
  expect(game.meleeArc).toBeUndefined();
  game.advance(dt, idle, no);
  expect(target.health).toBe(40);
});

test("death cancels windup, restart clears recovery and arc", ({ onTestFinished }) => {
  const game = setup();
  onTestFinished(game.dispose);
  game.advance(5 * dt, idle, no, no, no, yes);
  damagePlayer(game.player, 100);
  game.advance(dt, idle, no);
  expect(game.windingUp).toBe(false);
  game.reset();
  game.advance(5 * dt, idle, no);
  expect(game.meleeArc).toBeUndefined();
  game.advance(9 * dt, idle, no, no, no, yes);
  expect(game.meleeArc).toBeDefined();
  game.reset();
  expect(game.meleeArc).toBeUndefined();
  game.advance(dt, idle, yes);
  expect(game.stats.shotsFired).toBe(1);
});

test("a locked gate blocks strikes and stops knockback, damage wakes idle targets", ({ onTestFinished }) => {
  const rooms = createFacility();
  const motion = createMovement(rooms);
  onTestFinished(motion.dispose);
  motion.step();
  motion.setLocked(rooms[1], true);
  const enemies = createEnemies([{ x: 8.9, z: 0 }]);
  const [enemy] = enemies.active;
  const player = createPlayer({ x: 7.2, z: 0 });
  player.aim = { x: 1, z: 0 };
  expect(strikeHits(player, enemies.active, motion.castCover, melee.range, halfArc).size).toBe(0);
  player.position.x = 10;
  player.aim.x = -1;
  const attack = createMelee(enemies, motion.castCover, motion.moveEnemy);
  for (let i = 0; i < 9; i++) {
    attack.beginTick(i === 0);
    attack.resolve(player, false);
  }
  expect(enemy.state).toBe("Pursue");
  expect(enemy.health).toBe(65);
  expect(enemy.position.x).toBeGreaterThanOrEqual(8.79);
  expect(enemy.position.x).toBeLessThan(8.9);
});

test("three timed strikes finish a Crawler with no ammunition and credit the kill", ({ onTestFinished }) => {
  const game = setup();
  onTestFinished(game.dispose);
  game.ammo.magazine = game.ammo.reserve = 0;
  for (let i = 0; i < 3; i++) {
    game.advance(dt, idle, no, no, no, yes);
    game.advance(35 * dt, idle, no);
    expect(game.meleeHit).toBe(true);
    expect(game.damageEvents[0].amount).toBe(i === 2 ? 30 : 35);
  }
  expect(game.enemies.size).toBe(0);
  expect(game.stats).toMatchObject({ shotsFired: 0, hits: 0, enemiesDefeated: 1 });
});

test("quick strikes use blade bonuses independently of the selected rifle", ({ onTestFinished }) => {
  const game = setup();
  onTestFinished(game.dispose);
  const { equipped } = game.loadout.bag;
  equipped.get(0)!.attributes = { damage: 5, criticalChance: 100 };
  equipped.get(3)!.attributes = { damage: 3, reach: 5, attackSpeed: 5 };
  game.loadout.reconcile();
  game.advance(9 * dt, idle, no, no, no, yes);
  expect([...game.enemies][0].health).toBe(62);
  expect(game.damageEvents).toMatchObject([{ amount: 38, critical: false }]);
  expect(game.meleeArc?.range).toBeCloseTo(2.1);
  game.advance(26 * dt, idle, no, no, no, yes);
  expect(game.windingUp).toBe(true);
});

test("a swing facing away from the enemy produces no impact", ({ onTestFinished }) => {
  const game = setup();
  onTestFinished(game.dispose);
  game.player.aim = { x: -1, z: 0 };
  game.advance(9 * dt, idle, no, no, no, yes);
  expect(game.meleeArc).toBeDefined();
  expect(game.meleeHit).toBe(false);
  expect(game.meleeSwing).toBe(true);
  game.advance(dt, idle, no);
  expect(game.meleeSwing).toBe(false);
});

test("melee reaches 52.5 degrees to either side of aim", () => {
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  const enemies = createEnemies([52.4, -52.4, 52.6, -52.6].map(degrees => {
    const angle = degrees * Math.PI / 180;
    return { x: 1.9 * Math.cos(angle), z: 1.9 * Math.sin(angle) };
  }), { ...crawler, radius: .001 });
  const [left, right] = enemies.active;
  expect([...strikeHits(player, enemies.active, clear, melee.range, halfArc)]).toEqual([left, right]);
});

test.each([crawler, rangedCrawler])("melee restarts only a displaced $deathSound windup", definition => {
  const enemies = createEnemies([{ x: 1, z: 0 }], definition);
  const [enemy] = enemies.active;
  const player = createPlayer({ x: 0, z: 0 });
  player.aim = { x: 1, z: 0 };
  function strike(blocked: boolean) {
    const attack = createMelee(enemies, clear, (target, delta) => {
      if (!blocked) target.position.x += delta.x;
    });
    for (let i = 0; i < 9; i++) {
      attack.beginTick(i === 0);
      attack.resolve(player, false);
    }
  }
  enemy.state = "AttackWindup";
  enemy.attackRemaining = dt;
  strike(true);
  expect(enemy.attackRemaining).toBe(dt);
  strike(false);
  expect(enemy.position.x).toBeCloseTo(1.75);
  expect(enemy.state).toBe("AttackWindup");
  expect(enemy.attackRemaining).toBe(definition.windupSeconds);
  enemy.health = 100;
  enemy.state = "AttackRecovery";
  enemy.attackRemaining = .12;
  strike(false);
  expect(enemy.position.x).toBeCloseTo(2.5);
  expect(enemy.attackRemaining).toBe(.12);
});
