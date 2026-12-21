import { testCover } from "../physics/test-movement";
import { expect, test } from "vitest";
import { stepAttacks } from "../game-core/attacks";
import { createEncounter } from "../game-core/encounter";
import { createEnemies } from "../game-core/enemies";
import { createFacility } from "../game-core/facility";
import { createPlayer } from "../game-core/player";
import { assaultRifle, createProjectiles } from "../game-core/projectiles";
import { tickSeconds } from "../game-core/time";
import { meleeReach, projectileHit } from "./hits";
import { createMovement } from "./movement";

const origin = { x: 0, z: 0 };
const end = { x: 5, z: 0 };

test("a level ray clears low cover, hits the nearest body and respects vertical gaps", ({ onTestFinished }) => {
  const [room] = createFacility("entry");
  const cover = { x: 1, z: 0, width: 0.02, depth: 2, height: 0.75 };
  const physics = createMovement([{ ...room, obstacles: [cover] }]);
  onTestFinished(physics.dispose);
  physics.step();
  const { active } = createEnemies([{ x: 4, z: 0 }, { x: 2, z: 0 }]);
  const [far, near] = active;
  const trace = (y: number) => projectileHit(origin, end, y, physics.castCover, active);
  expect(trace(0.6)?.point.x).toBeCloseTo(0.99);
  expect(trace(0.9)?.victim).toBe(near);
  expect(trace(1.3)).toBeUndefined();
  near.position.y = 1;
  expect(trace(0.9)?.victim).toBe(far);
  expect(trace(1.3)?.victim).toBe(near);
  active.delete(near);
  expect(trace(1.3)).toBeUndefined();
});

test("cover wins equal contacts and a Crawler retains its grounded radius", () => {
  const { active } = createEnemies([{ x: 2, z: 0 }]);
  const [enemy] = active;
  const wall = { x: 1.7, z: 0, width: 0.2, depth: 1, height: 1 };
  const hit = projectileHit(origin, end, 0.9, testCover([wall]), active);
  expect(hit?.point.x).toBeCloseTo(1.6);
  expect(hit?.victim).toBeUndefined();
  enemy.position.z = 0.39;
  expect(projectileHit(origin, end, 0.9, testCover([]), active)?.victim).toBe(enemy);
  enemy.position.z = 0.41;
  expect(projectileHit(origin, end, 0.9, testCover([]), active)).toBeUndefined();
});

test("shot keeps its launch height when the shooter changes elevation", () => {
  const player = createPlayer(origin);
  player.position.y = 0.5;
  player.aim = { x: 1, z: 0 };
  const enemies = createEnemies([{ x: 2, z: 0 }]);
  const shots = createProjectiles({ ...assaultRifle, muzzleHeight: 0.85 }, 1, undefined, enemies);
  shots.step(player, true, tickSeconds);
  player.position.y = 0;
  shots.step(player, false, 0.1);
  expect([...shots.active][0].height).toBeCloseTo(1.35);
  expect(shots.stats.hits).toBe(0);
});

test("a shot fired toward the doorway on the lockdown tick stops before spawn", ({ onTestFinished }) => {
  const [entry, ...others] = createFacility();
  const game = createEncounter(entry, () => {}, others);
  onTestFinished(game.dispose);
  game.player.position = { x: 8.9, z: 0 };
  game.player.aim = { x: -1, z: 0 };
  game.advance(tickSeconds, { right: 0, up: 0 }, () => true);
  expect(game.barriers).toHaveLength(2);
  expect(game.stats.shotsFired).toBe(1);
  expect(game.shots.size).toBe(0);
});

test("melee rechecks 3D range and gate sight at impact without another world step", ({ onTestFinished }) => {
  const rooms = createFacility();
  const physics = createMovement(rooms);
  onTestFinished(physics.dispose);
  physics.step();
  const { active } = createEnemies([{ x: 8.55, z: 0 }]);
  const [enemy] = active;
  const player = createPlayer({ x: 7.45, z: 0 });
  enemy.state = "Pursue";
  let hits = 0;
  const step = (dt: number) => stepAttacks(active, player, physics.castCover, dt, () => hits++);
  step(tickSeconds);
  expect(enemy.state).toBe("AttackWindup");
  physics.setLocked(rooms[1], true);
  step(enemy.definition.windupSeconds);
  expect(enemy.state).toBe("AttackRecovery");
  expect(hits).toBe(0);
  physics.setLocked(rooms[1], false);
  step(enemy.definition.recoverySeconds);
  expect(enemy.state).toBe("AttackWindup");
  player.position.y = 1;
  step(enemy.definition.windupSeconds);
  expect(hits).toBe(0);
  enemy.position.y = 1;
  expect(meleeReach(enemy, player.position, physics.castCover)).toBe(true);
});

test("a horizontal deck shot clears a lower Crawler and hits one at deck height", ({ onTestFinished }) => {
  const [entry] = createFacility();
  const game = createEncounter(entry, () => {});
  onTestFinished(game.dispose);
  game.player.position = { x: 2.5, z: 4, y: 0.75 };
  game.player.aim = { x: 1, z: 0 };
  game.advance(tickSeconds, { right: 0, up: 0 }, () => true);
  const [shot] = game.shots;
  const physics = createMovement([entry]);
  onTestFinished(physics.dispose);
  physics.step();
  const { active } = createEnemies([{ x: 4, z: 4 }, { x: 6, z: 4 }]);
  const [low, raised] = active;
  raised.position.y = 0.75;
  const end = { x: 7, z: 4 };
  expect(projectileHit(shot.position, end, shot.height, physics.castCover, active)?.victim).toBe(raised);
  expect(projectileHit(shot.position, end, 0.9, physics.castCover, active)?.victim).toBe(low);
});

test("Entry desk stops shots below the robot's waist and clears shots above it", ({ onTestFinished }) => {
  const physics = createMovement(createFacility("entry"));
  onTestFinished(physics.dispose);
  physics.step();
  const trace = (y: number) => projectileHit({ x: -1, z: -2 }, { x: 5, z: -2 }, y, physics.castCover, new Set());
  expect(trace(.91)?.point.x).toBeCloseTo(0);
  expect(trace(.93)).toBeUndefined();
});
