import type { Player } from "./player";
import type { createEnemies, Enemy } from "./enemies";
import { circleEntry, firstHit } from "./collision";
import type { Block, Point } from "./room";

export interface Weapon {
  name: string;
  damage: number;
  roundsPerMinute: number;
  speed: number;
  lifetime: number;
  spawnOffset: number;
  magazineCapacity: number;
  initialReserve: number;
  maxReserve: number;
  reloadSeconds: number;
}

export const assaultRifle: Readonly<Weapon> = {
  name: "Assault rifle",
  damage: 25,
  roundsPerMinute: 600,
  speed: 30,
  lifetime: 1.5,
  spawnOffset: 0.8,
  magazineCapacity: 30,
  initialReserve: 120,
  maxReserve: 240,
  reloadSeconds: 1.8,
};

export interface Projectile {
  position: Point;
  previous: Point;
  velocity: Point;
  remaining: number;
  damage: number;
}

export function createProjectiles(
  weapon: Readonly<Weapon> = assaultRifle,
  cap = 64,
  solids: readonly Block[] = [],
  enemies?: ReturnType<typeof createEnemies>,
) {
  const active = new Set<Projectile>();
  let cooldown = 0;
  const stats = { shotsFired: 0, hits: 0 };
  const ammo = {
    magazine: weapon.magazineCapacity,
    reserve: weapon.initialReserve,
    reloadRemaining: 0,
  };

  function cancelReload() {
    ammo.reloadRemaining = 0;
  }

  function impactPoint(start: Point, end: Point, damage: number) {
    const wall = firstHit(start, end, solids);
    if (!enemies) return wall?.point;
    let nearest = wall?.fraction ?? Infinity;
    let victim: Enemy | undefined;
    for (const enemy of enemies.active) {
      const t = circleEntry(start, end, enemy.position, enemy.definition.radius);
      if (t !== undefined && t < nearest) {
        nearest = t;
        victim = enemy;
      }
    }
    if (!victim) return wall?.point;
    stats.hits++;
    enemies.damage(victim, damage, "player");
    return {
      x: start.x + nearest * (end.x - start.x),
      z: start.z + nearest * (end.z - start.z),
    };
  }

  function step(player: Player, firing: boolean, seconds: number, reload = false) {
    for (const shot of active) {
      shot.remaining -= seconds;
      if (shot.remaining <= 1e-10) {
        active.delete(shot);
        continue;
      }
      Object.assign(shot.previous, shot.position);
      shot.position.x += shot.velocity.x * seconds;
      shot.position.z += shot.velocity.z * seconds;
      const impact = impactPoint(shot.previous, shot.position, shot.damage);
      if (impact) {
        shot.position = impact;
        active.delete(shot);
      }
    }

    cooldown = Math.max(0, cooldown - seconds);
    if (player.health <= 0) {
      cancelReload();
      return;
    }
    if (ammo.reloadRemaining > 0) {
      ammo.reloadRemaining -= seconds;
      if (ammo.reloadRemaining > 1e-10) return;
      ammo.reloadRemaining = 0;
      const transfer = Math.min(weapon.magazineCapacity - ammo.magazine, ammo.reserve);
      ammo.magazine += transfer;
      ammo.reserve -= transfer;
    } else if ((reload || (firing && ammo.magazine === 0)) &&
               ammo.magazine < weapon.magazineCapacity && ammo.reserve > 0) {
      ammo.reloadRemaining = weapon.reloadSeconds;
      return;
    }
    if (!firing || ammo.magazine === 0 || cooldown > 1e-10 || active.size >= cap) return;
    const { aim, position } = player;
    const start = {
      x: position.x + aim.x * weapon.spawnOffset,
      z: position.z + aim.z * weapon.spawnOffset,
    };
    // A shot that hits during the spawn segment still counts.
    ammo.magazine--;
    stats.shotsFired++;
    cooldown = 60 / weapon.roundsPerMinute;
    if (impactPoint(position, start, weapon.damage)) return;
    active.add({
      position: start,
      previous: { ...start },
      velocity: { x: aim.x * weapon.speed, z: aim.z * weapon.speed },
      remaining: weapon.lifetime,
      damage: weapon.damage,
    });
  }

  return { active, stats, step, ammo, cancelReload, weapon };
}
