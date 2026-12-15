import { firstHit } from "./collision";
import type { Enemy } from "./enemies";
import { distance } from "./navigation";
import type { Player } from "./player";
import type { Block } from "./room";

interface DamageEvent {
  enemyId: number;
  damage: number;
}

export function stepAttacks(
  active: ReadonlySet<Enemy>,
  player: Player,
  solids: readonly Block[],
  enemySeconds: number,
  onHit: (event: DamageEvent) => void,
) {
  if (enemySeconds <= 0) return;
  for (const enemy of active) {
    if (enemy.state === "Dead" || enemy.state === "Idle") continue;
    const config = enemy.definition;
    if (player.health <= 0) {
      enemy.state = "Idle";
      enemy.attackRemaining = 0;
      continue;
    }
    enemy.attackRemaining = Math.max(0, enemy.attackRemaining - enemySeconds);
    if (enemy.attackRemaining > 1e-10) continue;

    const inReach = distance(enemy.position, player.position) <= config.attackRange &&
      !firstHit(enemy.position, player.position, solids);

    if (enemy.state === "AttackWindup") {
      // Every attempt enters recovery, even when the player evades.
      enemy.state = "AttackRecovery";
      enemy.attackRemaining = config.recoverySeconds;
      if (inReach) onHit({ enemyId: enemy.id, damage: config.attackDamage });
    } else if (inReach) {
      enemy.state = "AttackWindup";
      enemy.attackRemaining = config.windupSeconds;
    } else {
      enemy.state = "Pursue";
    }
  }
}
