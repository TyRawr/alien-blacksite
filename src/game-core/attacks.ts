import { tickSeconds } from "./time";
import { meleeReach, shotReach, type Cover } from "../physics/hits";
import type { Enemy } from "./enemies";
import type { Player } from "./player";

export const swipe = { distance: .5, duration: .1, hitTicks: 2 };

interface DamageEvent {
  enemyId: number;
  damage: number;
}

export function stepAttacks(
  active: ReadonlySet<Enemy>,
  player: Player,
  cover: Cover,
  enemySeconds: number,
  onHit: (event: DamageEvent) => void,
  launch?: (enemy: Enemy, target: Player) => void,
) {
  const attacks = { swipe: false, spit: false };
  if (enemySeconds <= 0) return attacks;
  for (const enemy of active) {
    if (enemy.state === "Dead" || enemy.state === "Idle") continue;
    const config = enemy.definition;
    if (player.health <= 0) {
      enemy.state = "Idle";
      enemy.attackRemaining = 0;
      continue;
    }
    enemy.attackRemaining = Math.max(0, enemy.attackRemaining - enemySeconds);
    // Pursuit has already moved the Crawler this tick. Only a missed swipe can connect.
    if (enemy.state === "AttackRecovery" && enemy.swipeStep?.canHit &&
        config.recoverySeconds - enemy.attackRemaining <= swipe.hitTicks * tickSeconds + 1e-10 &&
        meleeReach(enemy, player.position, cover)) {
      enemy.swipeStep.canHit = false;
      if (!player.invulnerable) onHit({ enemyId: enemy.id, damage: config.attackDamage });
    }
    if (enemy.attackRemaining > 1e-10) continue;

    const inReach = config.projectile
      ? shotReach(enemy, player.position, config.projectile.height, cover)
      : meleeReach(enemy, player.position, cover);

    if (enemy.state === "AttackWindup") {
      // Every attempt enters recovery, even when the player evades.
      enemy.state = "AttackRecovery";
      enemy.attackRemaining = config.recoverySeconds;
      if (config.projectile) attacks.spit ||= inReach;
      else {
        attacks.swipe = true;
        // Commit to the impact direction even if the target moves.
        const dx = player.position.x - enemy.position.x;
        const dz = player.position.z - enemy.position.z;
        const distance = Math.hypot(dx, dz);
        const travel = Math.min(swipe.distance, distance - config.radius - .2);
        enemy.swipeStep = travel > 0
          ? { x: dx * travel / distance, z: dz * travel / distance, canHit: !inReach }
          : undefined;
      }
      if (inReach) {
        if (config.projectile) launch?.(enemy, player);
        else if (!player.invulnerable) onHit({ enemyId: enemy.id, damage: config.attackDamage });
      }
    } else if (inReach) {
      enemy.swipeStep = undefined;
      enemy.state = "AttackWindup";
      enemy.attackRemaining = config.windupSeconds;
    } else {
      enemy.state = "Pursue";
    }
  }
  return attacks;
}
