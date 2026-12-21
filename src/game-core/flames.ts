import type { createEnemies, Enemy } from "./enemies";
import type { ActorPosition, Point } from "./room";
import { projectileHit, type Cover } from "../physics/hits";

export const flameConfig = {
  range: 6.5, degrees: 30, rays: 9, duration: 2, interval: .5,
  burnDamage: 5, maxStacks: 3, rampSeconds: .3, fadeSeconds: .4,
};

type Position = Required<ActorPosition>;
export interface FlameJet {
  origin: Position;
  ends: Position[];
  pressure: number;
  release: number;
}

export function createFlames(cover: Cover, enemies?: ReturnType<typeof createEnemies>) {
  const burning = new Map<Enemy, { stacks: number; remaining: number; next: number }>();
  let jet: FlameJet | undefined;
  let pulses = 0;

  function step(dt: number, spraying: boolean) {
    // The visual envelope follows trigger state, not the interval between fuel pulses.
    if (jet) {
      if (spraying) {
        jet.pressure = Math.min(1, jet.pressure * (1 - jet.release) + dt / flameConfig.rampSeconds);
        jet.release = 0;
      } else {
        jet.release += dt / flameConfig.fadeSeconds;
        if (jet.release >= 1 - 1e-10) jet = undefined;
      }
    }
    for (const [enemy, burn] of burning) {
      burn.remaining -= dt;
      burn.next -= dt;
      if (enemy.health && burn.next <= 1e-10) {
        enemies?.damage(enemy, flameConfig.burnDamage + burn.stacks - 1, "player");
        burn.next += flameConfig.interval;
      }
      if (!enemy.health || burn.remaining <= 1e-10) burning.delete(enemy);
    }
  }

  function fire(base: Position, tip: Position, aim: Point, target: Position | undefined,
    damage: number, critical: boolean) {
    pulses++;
    const { range, degrees, rays, maxStacks, duration, interval } = flameConfig;
    const victims = new Set<Enemy>();
    const bodies = enemies?.active ?? [];
    const close = projectileHit(base, tip, base.y, cover, bodies, tip.y);
    const origin = close ? base : tip;
    const ends: Position[] = [];
    if (close) {
      if (close.victim) victims.add(close.victim);
      ends.push(close.point);
    } else {
      const dx = target ? target.x - tip.x : aim.x;
      const dz = target ? target.z - tip.z : aim.z;
      const forward = dx * aim.x + dz * aim.z > 0;
      const yaw = forward ? Math.atan2(dx, dz) : Math.atan2(aim.x, aim.z);
      const pitch = target && forward ? Math.atan2(target.y - tip.y, Math.hypot(dx, dz)) : 0;
      const reach = Math.max(0, range - Math.hypot(tip.x - base.x, tip.z - base.z));
      for (let i = 0; i < rays; i++) {
        const angle = yaw + (i / (rays - 1) - .5) * degrees * Math.PI / 180;
        const end = { x: tip.x + reach * Math.sin(angle) * Math.cos(pitch),
          y: tip.y + reach * Math.sin(pitch), z: tip.z + reach * Math.cos(angle) * Math.cos(pitch) };
        const hit = projectileHit(tip, end, tip.y, cover, bodies, end.y);
        ends.push(hit?.point ?? end);
        if (hit?.victim) victims.add(hit.victim);
      }
    }
    jet = { origin, ends, pressure: jet?.pressure ?? 0, release: 0 };
    // A wide target can intersect multiple rays but takes one hit per pulse.
    for (const enemy of victims) {
      enemies?.damage(enemy, damage, "player", critical);
      if (!enemy.health) { burning.delete(enemy); continue; }
      const burn = burning.get(enemy) ?? { stacks: 0, remaining: 0, next: interval };
      burn.stacks = Math.min(maxStacks, burn.stacks + 1);
      burn.remaining = duration;
      burning.set(enemy, burn);
    }
    return victims.size;
  }
  return { fire, step, burning, get jet() { return jet; }, get pulses() { return pulses; } };
}
