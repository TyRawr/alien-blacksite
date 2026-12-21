import RAPIER from "@dimforge/rapier3d-compat";
import { playerHeight, type Player } from "../game-core/player";
import type { Enemy } from "../game-core/enemies";
import type { ActorPosition, Point } from "../game-core/room";
import { ready } from "./ready";

await ready;

const identity = RAPIER.RotationOps.identity();
// Ray displacement spans one segment. A miss has no impact fraction.
export type Cover = (ray: RAPIER.Ray) => number | undefined;

export function projectileHit(start: Point, end: Point, y: number, cover: Cover, enemies: Iterable<Enemy>, endY = y) {
  const ray = new RAPIER.Ray({ ...start, y }, { x: end.x - start.x, y: endY - y, z: end.z - start.z });
  let first = cover(ray) ?? Infinity;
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
  return { point: ray.pointAt(first), victim };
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
  return cover(ray) === undefined;
}

export function shotReach(enemy: Enemy, target: Point, height: number, cover: Cover) {
  const { position, definition } = enemy;
  const delta = { x: target.x - position.x, y: 0, z: target.z - position.z };
  const range = Math.hypot(delta.x, delta.z);
  if (range < 1e-6 || range > definition.attackRange) return false;
  const ray = new RAPIER.Ray({ ...position, y: (position.y ?? 0) + height }, delta);
  return cover(ray) === undefined;
}

export function enemyShotHit(start: Point, end: Point, height: number, cover: Cover,
  player: Player, previous: ActorPosition, passingThrough = false) {
  const origin = { ...start, y: height };
  const delta = { x: end.x - start.x, y: 0, z: end.z - start.z };
  const wall = cover(new RAPIER.Ray(origin, delta)) ?? Infinity;
  // Subtract player displacement to sweep against the capsule at tick start.
  // Both rays use fractions of this same tick, so nearer cover wins ties.
  const { position, radius } = player;
  const relative = {
    x: delta.x - (position.x - previous.x),
    y: (previous.y ?? 0) - (position.y ?? 0),
    z: delta.z - (position.z - previous.z),
  };
  const body = new RAPIER.Capsule(playerHeight / 2 - radius, radius);
  const center = { ...previous, y: (previous.y ?? 0) + playerHeight / 2 };
  const t = body.castRay(new RAPIER.Ray(origin, relative), center, identity, 1, true);
  // A shot already inside at dash end can exit, but a fresh crossing can hit.
  const evaded = player.invulnerable || (passingThrough && t === 0);
  if (!evaded && t >= 0 && t < wall - 1e-6) return "player";
  if (Number.isFinite(wall)) return "cover";
  if (evaded && t >= 0) return "evaded";
}

// Like projectiles, query live poses directly. Each enemy owns one hurtbox.
export function strikeHits(player: Player, enemies: Iterable<Enemy>, cover: Cover,
  range: number, halfArc: number) {
  const { position, aim } = player;
  const bottom = position.y ?? 0;
  const center = { ...position, y: bottom + playerHeight / 2 };
  const reach = new RAPIER.Cylinder(playerHeight / 2, range);
  const hits = new Set<Enemy>();
  for (const enemy of enemies) {
    const { radius, height } = enemy.definition;
    const { x, y = 0, z } = enemy.position;
    const low = Math.max(bottom, y);
    const high = Math.min(bottom + playerHeight, y + height);
    if (high <= low) continue;
    const body = new RAPIER.Cylinder(height / 2, radius);
    const pose = { x, y: y + height / 2, z };
    if (!reach.intersectsShape(center, identity, body, pose, identity)) continue;

    // Clamp to the nearest arc edge so a partially exposed hurtbox can count.
    const dx = x - position.x, dz = z - position.z;
    const angle = Math.atan2(aim.x * dz - aim.z * dx, aim.x * dx + aim.z * dz);
    const offset = Math.max(-halfArc, Math.min(halfArc, angle));
    const c = Math.cos(offset), s = Math.sin(offset);
    const ray = new RAPIER.Ray({ ...position, y: (low + high) / 2 }, {
      x: range * (aim.x * c - aim.z * s), y: 0, z: range * (aim.z * c + aim.x * s),
    });
    const t = body.castRay(ray, pose, identity, 1, true);
    if (t >= 0 && t < (cover(ray) ?? Infinity) - 1e-6) hits.add(enemy);
  }
  return hits;
}
