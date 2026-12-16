import type { Player } from "./player";
import type { createEnemies } from "./enemies";
import { projectileHit, type Cover } from "../physics/hits";
import type { Point } from "./room";

export interface Weapon {
  name: string;
  damage: number;
  roundsPerMinute: number;
  speed: number;
  lifetime: number;
  spawnOffset: number;
  muzzleHeight: number;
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
  muzzleHeight: 0.9,
  magazineCapacity: 30,
  initialReserve: 120,
  maxReserve: 240,
  reloadSeconds: 1.8,
};

export const sidearm: Readonly<Weapon> = {
  ...assaultRifle, name: "Sidearm", magazineCapacity: 12, reloadSeconds: 1.2,
  initialReserve: Infinity, maxReserve: Infinity, roundsPerMinute: 300, damage: 20,
};

export interface Projectile {
  position: Point;
  previous: Point;
  velocity: Point;
  height: number;
  remaining: number;
  damage: number;
}

export function createProjectiles(
  weapon: Readonly<Weapon> = assaultRifle,
  cap = 64,
  cover: Cover = () => undefined,
  enemies?: ReturnType<typeof createEnemies>,
  random = Math.random,
) {
  let criticalChance = 0;
  const active = new Set<Projectile>();
  let cooldown = 0;
  const stats = { shotsFired: 0, hits: 0 };
  const primary = weapon;
  const primaryAmmo = {
    magazine: weapon.magazineCapacity,
    reserve: weapon.initialReserve,
    reloadRemaining: 0,
  };

  let ammo = primaryAmmo;
  function equip(next: Readonly<Weapon>, magazine: number) {
    cancelReload();
    weapon = next;
    ammo = next === primary ? primaryAmmo : { magazine, reserve: next.initialReserve, reloadRemaining: 0 };
    ammo.magazine = magazine;
  }

  function cancelReload() {
    ammo.reloadRemaining = 0;
  }

  function impactPoint(start: Point, end: Point, height: number, damage: number) {
    const hit = projectileHit(start, end, height, cover, enemies?.active ?? []);
    if (hit?.victim && enemies) {
      stats.hits++;
      enemies.damage(hit.victim, damage, "player");
    }
    return hit?.point;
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
      const impact = impactPoint(shot.previous, shot.position, shot.height, shot.damage);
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
    const height = (position.y ?? 0) + weapon.muzzleHeight;
    const damage = criticalChance && random() * 100 < criticalChance ? weapon.damage * 2 : weapon.damage;
    if (impactPoint(position, start, height, damage)) return;
    active.add({
      position: start,
      height,
      previous: { ...start },
      velocity: { x: aim.x * weapon.speed, z: aim.z * weapon.speed },
      remaining: weapon.lifetime,
      damage,
    });
  }

  return { active, stats, step, equip, cancelReload, primaryAmmo, primary,
    applyStats(stats: { damage: number; reloadSeconds: number; criticalChance: number }) {
      if (ammo.reloadRemaining && weapon.reloadSeconds !== stats.reloadSeconds)
        ammo.reloadRemaining *= stats.reloadSeconds / weapon.reloadSeconds;
      criticalChance = stats.criticalChance;
      weapon = { ...weapon, damage: stats.damage, reloadSeconds: stats.reloadSeconds };
    },
    get ammo() { return ammo; }, get weapon() { return weapon; } };
}
