import RAPIER from "@dimforge/rapier3d-compat";
import type { Enemy } from "../game-core/enemies";
import type { ActorPosition, Point } from "../game-core/room";
import type { Cover } from "./hits";
import { ready } from "./ready";

await ready;

export interface Explosion {
  radius: number;
  edgeFraction: number;
  knockback: number;
}

export interface Burst {
  point: Required<ActorPosition>;
  radius: number;
}

const identity = RAPIER.RotationOps.identity();

// Use current enemy poses, as in projectileHit. Cover shields the body when
// the midpoint is hidden. The nearest point on the cylinder controls falloff.
export function explosionHits(point: Required<ActorPosition>, from: Required<ActorPosition>,
  config: Explosion, enemies: Iterable<Enemy>, cover: Cover) {
  const hits = new Map<Enemy, { fraction: number; push: Point }>();
  const sphere = new RAPIER.Ball(config.radius + 1e-5);
  // Back up along the incoming segment so a floor or wall hit can radiate
  // back into the room without leaking through the struck surface.
  const length = Math.hypot(from.x - point.x, from.y - point.y, from.z - point.z);
  const back = length ? Math.min(1, .002 / length) : 0;
  const start = {
    x: point.x + (from.x - point.x) * back,
    y: point.y + (from.y - point.y) * back,
    z: point.z + (from.z - point.z) * back,
  };
  for (const enemy of enemies) {
    if (hits.has(enemy)) continue;
    const { x, y = 0, z } = enemy.position;
    const { radius, height } = enemy.definition;
    const center = { x, y: y + height / 2, z };
    const body = new RAPIER.Cylinder(height / 2, radius);
    if (!sphere.intersectsShape(point, identity, body, center, identity)) continue;
    const dx = x - point.x, dz = z - point.z;
    const planar = Math.hypot(dx, dz);
    const distance = Math.hypot(Math.max(0, planar - radius), Math.max(0, Math.abs(center.y - point.y) - height / 2));
    if (distance > config.radius + 1e-6) continue;
    const direction = { x: x - start.x, y: center.y - start.y, z: z - start.z };
    if (distance > 1e-6 && cover(new RAPIER.Ray(start, direction)) !== undefined) continue;
    const fraction = 1 - (1 - config.edgeFraction) * Math.min(1, distance / config.radius);
    const scale = planar > 1e-6 ? config.knockback * fraction / planar : 0;
    hits.set(enemy, { fraction, push: { x: dx * scale, z: dz * scale } });
  }
  return hits;
}
