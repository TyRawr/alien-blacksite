import type { Player } from "./player";
import type { createEnemies } from "./enemies";
import { projectileHit, type Cover } from "../physics/hits";
import type { ActorPosition, Point } from "./room";

export interface Weapon {
  name: string;
  pistol?: boolean;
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
  ...assaultRifle, name: "Sidearm", pistol: true, magazineCapacity: 12, reloadSeconds: 1.2,
  initialReserve: 108, maxReserve: 108, roundsPerMinute: 225, spawnOffset: 1.06, damage: 20,
};

export interface Projectile {
  pistol?: boolean;
  position: Point;
  previous: Point;
  velocity: ActorPosition;
  previousHeight?: number;
  origin?: Required<ActorPosition>;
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
  const pistolFeedback = { shots: 0, hitTicks: 0 };
  const stats = { shotsFired: 0, hits: 0 };
  const primary = weapon.pistol ? assaultRifle : weapon;
  function initialAmmo(config: Readonly<Weapon>) {
    return { magazine: config.magazineCapacity, reserve: config.initialReserve, reloadRemaining: 0 };
  }
  const primaryAmmo = initialAmmo(primary);
  const pistolAmmo = initialAmmo(weapon.pistol ? weapon : sidearm);
  let ammo = weapon.pistol ? pistolAmmo : primaryAmmo;
  function equip(next: Readonly<Weapon>, magazine: number) {
    cancelReload();
    weapon = next;
    ammo = next.pistol ? pistolAmmo : primaryAmmo;
    ammo.magazine = magazine;
  }

  function cancelReload() {
    ammo.reloadRemaining = 0;
  }

  const impacts = { surface: 0, enemy: 0 };
  let impact: { point: Required<ActorPosition>; ticks: number } | undefined;

  function impactPoint(start: Point, end: Point, height: number, damage: number, pistol?: boolean, endY = height) {
    const hit = projectileHit(start, end, height, cover, enemies?.active ?? [], endY);
    if (hit && !hit.victim) {
      impacts.surface++;
      impact = { point: hit.point, ticks: 5 };
    }
    if (hit?.victim && enemies) {
      impacts.enemy++;
      stats.hits++;
      const before = hit.victim.health;
      enemies.damage(hit.victim, damage, "player");
      if (pistol && hit.victim.health < before) pistolFeedback.hitTicks = 6;
    }
    return hit?.point;
  }

  function step(player: Player, firing: boolean, seconds: number, reload = false) {
    if (impact && --impact.ticks <= 0) impact = undefined;
    if (pistolFeedback.hitTicks) pistolFeedback.hitTicks--;
    for (const shot of active) {
      shot.remaining -= seconds;
      if (shot.remaining <= 1e-10) {
        active.delete(shot);
        continue;
      }
      Object.assign(shot.previous, shot.position);
      shot.position.x += shot.velocity.x * seconds;
      shot.position.z += shot.velocity.z * seconds;
      shot.previousHeight = shot.height;
      shot.height += (shot.velocity.y ?? 0) * seconds;
      const impact = impactPoint(shot.previous, shot.position, shot.previousHeight, shot.damage, shot.pistol, shot.height);
      if (impact) {
        shot.position = { x: impact.x, z: impact.z };
        shot.height = impact.y;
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
    const { aim, position, shotTarget } = player;
    const range = shotTarget ? Math.hypot(shotTarget.x - position.x, shotTarget.z - position.z) : Infinity;
    // Pull the origin back for close clicks so shots never reverse past the cursor.
    const offset = Math.min(weapon.spawnOffset, range * 0.9);
    const tip = player.shotOrigin;
    const start = tip ? { x: tip.x, z: tip.z } : {
      x: position.x + aim.x * offset,
      z: position.z + aim.z * offset,
    };
    // A shot that hits during the spawn segment still counts.
    ammo.magazine--;
    stats.shotsFired++;
    if (weapon.pistol) pistolFeedback.shots++;
    cooldown = 60 / weapon.roundsPerMinute;
    const baseHeight = (position.y ?? 0) + weapon.muzzleHeight;
    const height = tip?.y ?? baseHeight;
    const damage = criticalChance && random() * 100 < criticalChance ? weapon.damage * 2 : weapon.damage;
    if (impactPoint(position, start, baseHeight, damage, weapon.pistol, height)) return;
    const velocity: ActorPosition = { x: aim.x * weapon.speed, z: aim.z * weapon.speed };
    if (shotTarget) {
      const dx = shotTarget.x - start.x, dy = shotTarget.y - height, dz = shotTarget.z - start.z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance > 1e-6) {
        const scale = weapon.speed / distance;
        velocity.x = dx * scale;
        velocity.y = dy * scale;
        velocity.z = dz * scale;
      }
    }
    active.add({
      pistol: weapon.pistol,
      origin: tip,
      position: start,
      height,
      previous: { ...start },
      velocity,
      remaining: weapon.lifetime,
      damage,
    });
  }

  return { active, stats, impacts, pistolFeedback, step, equip, cancelReload, primaryAmmo, pistolAmmo, primary,
    applyStats(stats: { damage: number; reloadSeconds: number; criticalChance: number }) {
      if (ammo.reloadRemaining && weapon.reloadSeconds !== stats.reloadSeconds)
        ammo.reloadRemaining *= stats.reloadSeconds / weapon.reloadSeconds;
      criticalChance = stats.criticalChance;
      weapon = { ...weapon, damage: stats.damage, reloadSeconds: stats.reloadSeconds };
    },
    get impact() { return impact; },
    get ammo() { return ammo; }, get weapon() { return weapon; } };
}
