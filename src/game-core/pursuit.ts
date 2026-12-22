import { swipe } from "./attacks";
import type { Enemy } from "./enemies";
import { distance, type createNavigation } from "./navigation";
import type { Point } from "./room";

export function pursue(
  active: ReadonlySet<Enemy>, player: Point, seconds: number,
  nav: ReturnType<typeof createNavigation>,
  moveEnemy: (enemy: Enemy, delta: Point) => void,
) {
  if (seconds <= 0) return;
  for (const enemy of active) {
    if (enemy.state === "Dead") continue;
    const { position, definition: config } = enemy;
    Object.assign(enemy.previous, position);
    // New wave arrivals stay in place until visible. Damage reveals them early.
    if (enemy.materializeRemaining) {
      enemy.materializeRemaining = Math.max(0, enemy.materializeRemaining - seconds);
      if (enemy.state === "Idle") continue;
    }
    if (enemy.state === "AttackWindup") continue;
    if (enemy.state === "AttackRecovery") {
      if (enemy.swipeStep) {
        const elapsed = config.recoverySeconds - enemy.attackRemaining;
        const t = Math.min(1, Math.max(0, elapsed / swipe.duration));
        const next = Math.min(1, t + seconds / swipe.duration);
        const fraction = (next - t) * (2 - next - t);
        const { x, z } = enemy.swipeStep;
        moveEnemy(enemy, { x: x * fraction, z: z * fraction });
        if (next >= 1 - 1e-10) enemy.swipeStep = undefined;
      }
      continue;
    }
    const range = distance(position, player);
    if (enemy.state === "Idle" && range > config.detectionRadius) continue;
    enemy.state = "Pursue";
    enemy.repathIn -= seconds;
    let target = player;
    const direct = nav.clear(position, player);
    if (direct) {
      enemy.path.length = 0;
    } else {
      if (enemy.repathIn <= 1e-10) {
        enemy.path = nav.route(position, player);
        enemy.repathIn = config.repathSeconds;
      }
      // Skip grid turns when a straight shortcut has enough clearance.
      const visible = enemy.path.findIndex(p => nav.clear(position, p));
      if (visible < 0) continue;
      enemy.path.length = visible + 1;
      target = enemy.path[visible];
    }

    const d = distance(position, target);
    const budget = config.speed * seconds;
    const step = Math.min(budget, direct ? Math.max(0, d - config.stopDistance) : d);
    let x = d ? (target.x - position.x) * step / d : 0;
    let z = d ? (target.z - position.z) * step / d : 0;
    for (const other of active) {
      if (other === enemy || other.state === "Dead") continue;
      const gap = distance(position, other.position);
      const overlap = config.radius + other.definition.radius - gap;
      if (overlap <= 0) continue;
      const push = Math.min(budget, overlap / 2);
      x += push * (gap ? (position.x - other.position.x) / gap : Math.sign(enemy.id - other.id));
      z += gap ? push * (position.z - other.position.z) / gap : 0;
    }
    if (budget <= 0) continue;
    const scale = budget / Math.max(budget, Math.hypot(x, z));
    const delta = { x: x * scale, z: z * scale };
    moveEnemy(enemy, delta);
  }
}
