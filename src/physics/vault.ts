import RAPIER from "@dimforge/rapier3d-compat";
import { playerHeight, vaultConfig } from "../game-core/player";
import { stepHeight, type ActorPosition, type Point } from "../game-core/room";
import { ticksPerSecond } from "../game-core/time";
import { enemyQueryGroups, roomQueryGroups } from "./room-colliders";

const identity = RAPIER.RotationOps.identity();
// Include open thresholds too. A vault stays in one room even if a gate locks.
const groups = roomQueryGroups | enemyQueryGroups;

export function planVault(world: RAPIER.World, vaultable: ReadonlySet<number>,
  start: ActorPosition, direction: Point, radius: number) {
  if ((start.y ?? 0) !== 0 || !vaultable.size) return;
  const forward = new RAPIER.Ray({ ...start, y: stepHeight }, { ...direction, y: 0 });
  const hit = world.castRayAndGetNormal(forward, (radius + vaultConfig.reach) * Math.SQRT2,
    true, undefined, groups);
  if (!hit || !vaultable.has(hit.collider.handle)) return;

  // Cross perpendicular to the face, including diagonal WASD approaches.
  const axis = Math.abs(hit.normal.x) > 0.5 ? "x" : "z";
  const side = axis === "x" ? "z" : "x";
  const sign = Math.sign(direction[axis]);
  const half = hit.collider.halfExtents();
  if (!half) return;
  const center = hit.collider.translation();
  const height = 2 * half.y;
  const distance = (center[axis] - start[axis]) * sign;
  if (height <= stepHeight + 1e-6 || height > vaultConfig.maxHeight + 1e-6 ||
      half[axis] * 2 > vaultConfig.maxWidth + 1e-6 ||
      distance - half[axis] > radius + vaultConfig.reach + 1e-6 ||
      Math.abs(start[side] - center[side]) + radius > half[side]) return;

  const travel = sign * (distance + half[axis] + radius + 0.15);
  const end = { ...start, [axis]: start[axis] + travel, y: 0 };
  const support = world.castRay(new RAPIER.Ray({ ...end, y: 0.1 }, { x: 0, y: -1, z: 0 }),
    0.11, true, undefined, groups);
  if (!support || Math.abs(support.timeOfImpact - 0.1) > 0.001) return;

  const body = new RAPIER.Capsule(playerHeight / 2 - radius, radius);
  const base = playerHeight / 2 + 0.002;
  // Respect the same floor footprint as walking, except for the selected bar.
  if (world.castShape({ ...start, y: base }, identity,
    { x: end.x - start.x, y: 0, z: end.z - start.z }, body, 0, 1, true,
    undefined, groups, hit.collider)) return;

  // Sweep every fixed-tick segment including the target, overhead and landing.
  // Room geometry is static and thresholds were excluded from the route above.
  const ticks = Math.round(vaultConfig.duration * ticksPerSecond);
  const path: RAPIER.Vector[] = [];
  let from = { ...start, y: 0 };
  for (let i = 1; i <= ticks; i++) {
    const t = i / ticks;
    const u = Math.min(1, Math.max(0, (t - 0.25) * 2));
    const to = { ...start, [axis]: start[axis] + travel * u * u * (3 - 2 * u),
      y: (height + 0.16) * 4 * t * (1 - t) };
    const delta = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    if (world.castShape({ ...from, y: from.y + base }, identity, delta, body, 0, 1, true,
      undefined, groups)) return;
    path.push(to);
    from = to;
  }
  return path;
}
