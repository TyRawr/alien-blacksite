import { strikeHits, type Cover } from "../physics/hits";
import type { createEnemies, Enemy } from "./enemies";
import type { Player } from "./player";
import type { ActorPosition, Point } from "./room";
import { ticksPerSecond } from "./time";

export const melee = {
  damage: 35, range: 2, arcDegrees: 105, knockback: 0.75,
  windupSeconds: 0.15, recoverySeconds: 0.45,
} as const;
export const halfArc = melee.arcDegrees * Math.PI / 360;

export function createMelee(enemies: ReturnType<typeof createEnemies>, cover: Cover,
  move: (enemy: Enemy, delta: Point) => void, random = Math.random) {
  let stats: {
    damage: number; range: number; windupSeconds: number; recoverySeconds: number; criticalChance: number;
  } = { ...melee, criticalChance: 0 };
  let swing = stats;
  let windup = 0;
  let recovery = 0;
  const strikeTicks = Math.round(0.15 * ticksPerSecond);
  let arc: { progress: number; position: ActorPosition; aim: Point; range: number } | undefined;
  let displayTicks = 0;

  return {
    applyStats(next: typeof stats) { stats = next; },
    get busy() { return windup > 0 || recovery > 0; },
    cancel() { windup = displayTicks = 0; arc = undefined; },
    get arc() { return arc; },
    get windingUp() { return windup > 0; },
    beginTick(pressed: boolean) {
      if (displayTicks > 0) displayTicks--;
      if (!displayTicks) arc = undefined;
      else if (arc) arc.progress = 1 - displayTicks / strikeTicks;
      if (recovery > 0) {
        recovery--;
        return true;
      }
      if (pressed && !windup) {
        swing = stats;
        windup = Math.round(swing.windupSeconds * ticksPerSecond);
      }
      return windup > 0;
    },
    resolve(player: Player, firearmHit: boolean) {
      // Hold the last windup tick while an earlier round deals damage.
      if (!windup || (windup === 1 && firearmHit)) return;
      windup--;
      if (windup > 0) return;
      const duration = Math.round((swing.windupSeconds + swing.recoverySeconds) * ticksPerSecond);
      recovery = duration - Math.round(swing.windupSeconds * ticksPerSecond);
      arc = { progress: 0, range: swing.range, position: { ...player.position }, aim: { ...player.aim } };
      displayTicks = strikeTicks;
      const hits = strikeHits(player, enemies.active, cover, swing.range, halfArc);
      for (const enemy of hits) {
        const critical = swing.criticalChance > 0 && random() * 100 < swing.criticalChance;
        enemies.damage(enemy, swing.damage * (critical ? 2 : 1), "player", critical);
        if (!enemy.health) continue;
        const dx = enemy.position.x - player.position.x;
        const dz = enemy.position.z - player.position.z;
        const distance = Math.hypot(dx, dz);
        const away = distance ? { x: dx / distance, z: dz / distance } : player.aim;
        move(enemy, { x: away.x * melee.knockback, z: away.z * melee.knockback });
        enemy.repathIn = 0;
      }
      return hits.size > 0;
    },
  };
}
