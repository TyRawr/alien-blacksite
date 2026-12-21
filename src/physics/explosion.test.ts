import { expect, test } from "vitest";
import { createEnemies } from "../game-core/enemies";
import { createFacility } from "../game-core/facility";
import { grenadeLauncher } from "../game-core/projectiles";
import { explosionHits } from "./explosion";
import { createMovement } from "./movement";
import { testCover } from "./test-movement";

const center = { x: 0, y: .6, z: 0 };
const from = { ...center, x: -.2 };
const config = grenadeLauncher.explosion;

test("blast includes tangent bodies, accounts for height and deduplicates targets", () => {
  const [near, middle, edge, far, above, high] = createEnemies([
    { x: 0, z: 0 }, { x: 1.65, z: 0 }, { x: 0, z: -2.9 }, { x: 2.901, z: 0 },
    { x: 0, z: 0 }, { x: 0, z: 0 },
  ]).active;
  above.position.y = 3.1;
  high.position.y = 3.11;
  const hits = explosionHits(center, from, config, [near, near, middle, edge, far, above, high], testCover([]));
  expect(hits.size).toBe(4);
  expect(hits.get(near)).toEqual({ fraction: 1, push: { x: 0, z: 0 } });
  expect(hits.get(middle)?.fraction).toBeCloseTo(.75);
  expect(hits.get(middle)?.push.x).toBeCloseTo(1.125);
  expect(hits.get(edge)?.fraction).toBeCloseTo(.5);
  expect(hits.get(edge)?.push.z).toBeCloseTo(-.75);
  expect(hits.get(above)?.fraction).toBeCloseTo(.5);
});

test("a surface impact can hit on the near side but not through a thin wall", () => {
  const [front, back] = createEnemies([{ x: -1, z: 0 }, { x: 1, z: 0 }]).active;
  const cover = testCover([{ x: .01, z: 0, width: .02, height: 2, depth: 4 }]);
  const hits = explosionHits(center, from, config, [front, back], cover);
  expect([...hits.keys()]).toEqual([front]);
});

test("closed gates shield a blast immediately", ({ onTestFinished }) => {
  const rooms = createFacility();
  const movement = createMovement(rooms);
  onTestFinished(movement.dispose);
  movement.step();
  const { active } = createEnemies([{ x: 8.7, z: 0 }]);
  const hits = () => explosionHits({ ...center, x: 7.4 }, { ...center, x: 7 }, config, active, movement.castCover);
  expect(hits().size).toBe(1);
  movement.setLocked(rooms[1], true);
  expect(hits().size).toBe(0);
});
