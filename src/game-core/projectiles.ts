import { createFlames } from "./flames";
import { grenadeArc } from "./grenade-arc";
import { explosionHits, type Burst, type Explosion } from "../physics/explosion";
import type { Player } from "./player";
import { knockBack, type createEnemies, type Enemy } from "./enemies";
import { projectileHit, type Cover } from "../physics/hits";
import type { ActorPosition, Point } from "./room";

interface Spread {
  pellets: number;
  degrees: number;
  fullRange: number;
  maxRange: number;
}

export interface Weapon {
  flame?: boolean;
  spread?: Spread;
  explosion?: Explosion;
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

export const shotgun = {
  ...assaultRifle, name: "Shotgun", damage: 87.5, roundsPerMinute: 75,
  magazineCapacity: 4, reloadSeconds: 2.1,
  spread: { pellets: 11, degrees: 45, fullRange: 3, maxRange: 9 },
} as const satisfies Weapon;

export const grenadeLauncher = {
  ...assaultRifle, name: "Grenade launcher", damage: 80, roundsPerMinute: 60,
  magazineCapacity: 4, reloadSeconds: 2.4, speed: 12, lifetime: 4,
  explosion: { radius: 2.5, edgeFraction: .5, knockback: 1.5 },
} as const satisfies Weapon;

export const flamethrower = {
  ...assaultRifle, name: "Flamethrower", flame: true, damage: 8,
  magazineCapacity: 50, reloadSeconds: 2.2, roundsPerMinute: 600,
} as const satisfies Weapon;

export function firearm(definition?: string) {
  if (definition === "flamethrower") return flamethrower;
  if (definition === "grenadeLauncher") return grenadeLauncher;
  return definition === "shotgun" ? shotgun : definition === "pistol" ? sidearm : assaultRifle;
}

// Pellets share one damage budget per target, even across simulation ticks.
interface Blast {
  source: Point;
  spread: Spread;
  struck: Set<Enemy>;
}

export interface Projectile {
  arc?: ReturnType<typeof grenadeArc>["arc"];
  blast?: Blast;
  explosion?: Explosion;
  critical?: boolean;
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
  moveEnemy?: (enemy: Enemy, delta: Point) => void,
) {
  const flames = createFlames(cover, enemies);
  let criticalChance = 0;
  const active = new Set<Projectile>();
  let cooldown = 0;
  let shotgunShots = 0;
  let launches = 0;
  const bursts: Burst[] = [];
  const laserShots = { pistol: 0, rifle: 0 };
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

  function impactPoint(start: Point, end: Point, height: number, endY: number,
    { damage, critical = false, blast, explosion }: Pick<Projectile, "damage" | "critical" | "blast" | "explosion">,
    landing?: Required<ActorPosition>) {
    const hit = projectileHit(start, end, height, cover, enemies?.active ?? [], endY);
    const point = hit?.point ?? landing;
    if (point && explosion) {
      bursts.push({ point, radius: explosion.radius });
      if (!enemies) return point;
      const affected = explosionHits(point, { ...start, y: height }, explosion, enemies.active, cover);
      for (const [enemy, { fraction, push }] of affected) {
        stats.hits++;
        enemies.damage(enemy, Math.round(damage * fraction * 2) / 2, "player", critical);
        if (enemy.health && moveEnemy) knockBack(enemy, push, moveEnemy);
      }
      return point;
    }
    if (blast && hit) {
      const { source, spread, struck } = blast;
      // A grazing pellet and a center hit on the same enemy must yield the same falloff.
      const target = hit.victim?.position ?? hit.point;
      const distance = Math.hypot(target.x - source.x, target.z - source.z);
      if (distance >= spread.maxRange) return hit.point;
      if (hit.victim) {
        if (struck.has(hit.victim)) return hit.point;
        struck.add(hit.victim);
        const fraction = (spread.maxRange - distance) / (spread.maxRange - spread.fullRange);
        damage = Math.max(1, Math.round(2 * damage * Math.min(1, fraction)) / 2);
      }
    }
    if (hit && !hit.victim) {
      impacts.surface++;
      impact = { point: hit.point, ticks: 5 };
    }
    if (hit?.victim && enemies) {
      impacts.enemy++;
      stats.hits++;
      enemies.damage(hit.victim, damage, "player", critical);
    }
    return hit?.point;
  }

  function step(player: Player, firing: boolean, seconds: number, reload = false) {
    const spraying = !!weapon.flame && firing && player.health > 0 && ammo.magazine > 0
      && !ammo.reloadRemaining && !(reload && ammo.reserve && ammo.magazine < weapon.magazineCapacity);
    flames.step(seconds, spraying);
    if (impact && --impact.ticks <= 0) impact = undefined;
    for (const shot of active) {
      shot.remaining -= seconds;
      if (shot.remaining <= 1e-10) {
        active.delete(shot);
        continue;
      }
      Object.assign(shot.previous, shot.position);
      shot.previousHeight = shot.height;
      const { arc, velocity } = shot;
      const dt = arc ? Math.min(seconds, arc.seconds) : seconds;
      shot.position.x += velocity.x * dt;
      shot.position.z += velocity.z * dt;
      shot.height += (velocity.y ?? 0) * dt;
      let landing: Required<ActorPosition> | undefined;
      if (arc) {
        shot.height -= .5 * arc.gravity * dt * dt;
        velocity.y = (velocity.y ?? 0) - arc.gravity * dt;
        arc.seconds -= dt;
        if (arc.seconds <= 1e-10) {
          landing = arc.target;
          shot.position.x = landing.x;
          shot.position.z = landing.z;
          shot.height = landing.y;
        }
      }
      const impact = impactPoint(shot.previous, shot.position, shot.previousHeight, shot.height, shot, landing);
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
    const spread = weapon.spread;
    const count = spread?.pellets ?? 1;
    if (!firing || ammo.magazine === 0 || cooldown > 1e-10 || (!weapon.flame && active.size + count > cap)) return;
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
    if (weapon.pistol) laserShots.pistol++;
    else if (!spread && !weapon.explosion && !weapon.flame) laserShots.rifle++;
    if (spread) shotgunShots++;
    if (weapon.explosion) launches++;
    cooldown = 60 / weapon.roundsPerMinute;
    const baseHeight = (position.y ?? 0) + weapon.muzzleHeight;
    const height = tip?.y ?? baseHeight;
    const critical = criticalChance > 0 && random() * 100 < criticalChance;
    const damage = critical ? weapon.damage * 2 : weapon.damage;
    if (weapon.flame) {
      stats.hits += flames.fire({ ...position, y: baseHeight }, { ...start, y: height }, aim, shotTarget, damage, critical);
      return;
    }
    const blast = spread ? { source: { ...position }, spread, struck: new Set<Enemy>() } : undefined;
    const payload = { damage, critical, blast, explosion: weapon.explosion };
    if (impactPoint(position, start, baseHeight, height, payload)) return;
    if (weapon.explosion && shotTarget) {
      const { velocity, arc } = grenadeArc({ ...start, y: height }, shotTarget, position.y ?? 0, weapon.speed);
      active.add({ ...payload, arc, velocity, origin: tip, height, position: start, previous: { ...start },
        remaining: weapon.lifetime });
      return;
    }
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
    // Fan out around the aimed trajectory, preserving its elevation and muzzle position.
    for (let i = 0; i < count; i++) {
      const angle = spread ? (i / (count - 1) - .5) * spread.degrees * Math.PI / 180 : 0;
      const c = Math.cos(angle), s = Math.sin(angle);
      active.add({
        ...payload, pistol: weapon.pistol,
        origin: tip, position: { ...start }, height, previous: { ...start },
        velocity: angle === 0 ? velocity : {
          x: velocity.x * c - velocity.z * s, z: velocity.x * s + velocity.z * c, y: velocity.y,
        },
        remaining: spread ? spread.maxRange / weapon.speed : weapon.lifetime,
      });
    }
  }

  return { flames, active, stats, impacts, laserShots, step, equip, cancelReload, primaryAmmo, pistolAmmo, primary,
    applyStats(stats: { damage: number; reloadSeconds: number; criticalChance: number }) {
      if (ammo.reloadRemaining && weapon.reloadSeconds !== stats.reloadSeconds)
        ammo.reloadRemaining *= stats.reloadSeconds / weapon.reloadSeconds;
      criticalChance = stats.criticalChance;
      weapon = { ...weapon, damage: stats.damage, reloadSeconds: stats.reloadSeconds };
    },
    bursts, get launches() { return launches; },
    get shotgunShots() { return shotgunShots; },
    get impact() { return impact; },
    get ammo() { return ammo; }, get weapon() { return weapon; } };
}
