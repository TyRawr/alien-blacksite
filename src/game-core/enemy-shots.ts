import { enemyShotHit, type Cover } from "../physics/hits";
import type { Enemy } from "./enemies";
import { damagePlayer, type Player } from "./player";
import type { Projectile } from "./projectiles";
import type { ActorPosition } from "./room";

export function createEnemyShots(cover: Cover) {
  const active = new Set<Projectile>();
  const passingThrough = new WeakSet<Projectile>();

  function launch(enemy: Enemy, target: Player) {
    const config = enemy.definition.projectile;
    if (!config) return;
    const { x, z, y = 0 } = enemy.position;
    const dx = target.position.x - x;
    const dz = target.position.z - z;
    const range = Math.hypot(dx, dz);
    if (!range) return;
    active.add({
      position: { x, z }, previous: { x, z }, height: y + config.height,
      velocity: { x: dx * config.speed / range, z: dz * config.speed / range },
      damage: enemy.definition.attackDamage, remaining: config.lifetime,
    });
  }

  function step(player: Player, previous: ActorPosition, seconds: number) {
    for (const shot of active) {
      const dt = Math.min(shot.remaining, seconds);
      Object.assign(shot.previous, shot.position);
      shot.position.x += shot.velocity.x * dt;
      shot.position.z += shot.velocity.z * dt;
      shot.remaining -= dt;
      const hit = enemyShotHit(shot.previous, shot.position, shot.height, cover, player, previous, passingThrough.has(shot));
      if (hit === "player") damagePlayer(player, shot.damage);
      if (hit === "evaded") passingThrough.add(shot);
      else passingThrough.delete(shot);
      if (hit === "player" || hit === "cover" || shot.remaining <= 1e-10) active.delete(shot);
    }
  }

  return { active, launch, step };
}
