import { strikeHits, type Cover } from "../physics/hits";
import type { createEnemies, Enemy } from "./enemies";
import type { Player } from "./player";
import type { ActorPosition, Point } from "./room";
import { ticksPerSecond } from "./time";

export const melee = {
  damage: 35, range: 1.5, arcDegrees: 90, knockback: 0.75,
  windupSeconds: 0.15, recoverySeconds: 0.45,
} as const;
export const halfArc = melee.arcDegrees * Math.PI / 360;

export function createMelee(enemies: ReturnType<typeof createEnemies>, cover: Cover,
  move: (enemy: Enemy, delta: Point) => void) {
  let windup = 0;
  let recovery = 0;
  let arc: { position: ActorPosition; aim: Point } | undefined;
  let displayTicks = 0;

  return {
    get busy() { return windup > 0 || recovery > 0; },
    cancel() { windup = displayTicks = 0; arc = undefined; },
    get arc() { return arc; },
    get windingUp() { return windup > 0; },
    beginTick(pressed: boolean) {
      if (displayTicks > 0) displayTicks--;
      if (!displayTicks) arc = undefined;
      if (recovery > 0) {
        recovery--;
        return true;
      }
      if (pressed && !windup) windup = Math.round(melee.windupSeconds * ticksPerSecond);
      return windup > 0;
    },
    resolve(player: Player, firearmHit: boolean) {
      // Hold the last windup tick while an earlier round deals damage.
      if (!windup || (windup === 1 && firearmHit)) return;
      windup--;
      if (windup > 0) return;
      recovery = Math.round(melee.recoverySeconds * ticksPerSecond);
      arc = { position: { ...player.position }, aim: { ...player.aim } };
      displayTicks = Math.round(0.15 * ticksPerSecond);
      for (const enemy of strikeHits(player, enemies.active, cover, melee.range, halfArc)) {
        enemies.damage(enemy, melee.damage, "player");
        if (!enemy.health) continue;
        const dx = enemy.position.x - player.position.x;
        const dz = enemy.position.z - player.position.z;
        const distance = Math.hypot(dx, dz);
        const away = distance ? { x: dx / distance, z: dz / distance } : player.aim;
        move(enemy, { x: away.x * melee.knockback, z: away.z * melee.knockback });
        enemy.repathIn = 0;
      }
    },
  };
}
