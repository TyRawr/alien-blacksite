import RAPIER from "@dimforge/rapier3d-compat";
import type { Enemy } from "../game-core/enemies";
import type { ActorPosition, Block, Point } from "../game-core/room";
import { ready } from "./ready";

await ready;

const identity = RAPIER.RotationOps.identity();
export type Cover = ((ray: RAPIER.Ray) => number | undefined) | readonly Block[];

// The displacement is the ray direction, so time of impact is a segment fraction.
function coverFraction(ray: RAPIER.Ray, cover: Cover) {
  if (typeof cover === "function") return cover(ray) ?? Infinity;
  // Standalone simulation tests supply blocks without an encounter world.
  let first = Infinity;
  for (const { x, z, width, height, depth } of cover) {
    const box = new RAPIER.Cuboid(width / 2, height / 2, depth / 2);
    const t = box.castRay(ray, { x, y: height / 2, z }, identity, 1, true);
    if (t >= 0) first = Math.min(first, t);
  }
  return first;
}

export function projectileHit(start: Point, end: Point, y: number, cover: Cover, enemies: Iterable<Enemy>) {
  const ray = new RAPIER.Ray({ ...start, y }, { x: end.x - start.x, y: 0, z: end.z - start.z });
  let first = coverFraction(ray, cover);
  let victim: Enemy | undefined;
  for (const enemy of enemies) {
    const { height, radius } = enemy.definition;
    const { x, y: base = 0, z } = enemy.position;
    // Query the current pose directly, including spawns and moves since world.step().
    const body = new RAPIER.Cylinder(height / 2, radius);
    const t = body.castRay(ray, { x, y: base + height / 2, z }, identity, 1, true);
    // Prefer cover for coincident contacts within Rapier's float precision.
    if (t >= 0 && t < first - 1e-6) {
      first = t;
      victim = enemy;
    }
  }
  if (!Number.isFinite(first)) return;
  const { x, z } = ray.pointAt(first);
  return { point: { x, z }, victim };
}

export function meleeReach(enemy: Enemy, target: ActorPosition, cover: Cover) {
  const { position, definition } = enemy;
  const base = position.y ?? 0;
  const delta = { x: target.x - position.x, y: (target.y ?? 0) - base, z: target.z - position.z };
  const distance = Math.hypot(delta.x, delta.y, delta.z);
  if (distance > definition.attackRange) return false;
  if (!distance) return true;
  // Equal offsets at both ends preserve the grounded center-to-center range.
  const ray = new RAPIER.Ray({ ...position, y: base + definition.height / 2 }, delta);
  return coverFraction(ray, cover) === Infinity;
}
