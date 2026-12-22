import type { ActorPosition, Point } from "./room";

export interface EnemyDefinition {
  deathSound: "crawler" | "spitter";
  projectile?: Readonly<{ height: number; speed: number; lifetime: number }>;
  maxHealth: number;
  radius: number;
  height: number;
  speed: number;
  attackDamage: number;
  attackRange: number;
  windupSeconds: number;
  recoverySeconds: number;
  detectionRadius: number;
  stopDistance: number;
  repathSeconds: number;
}

export const crawler: Readonly<EnemyDefinition> = {
  deathSound: "crawler", maxHealth: 100,
  radius: 0.4,
  height: 1.2,
  speed: 3.5,
  attackDamage: 20,
  attackRange: 1.2,
  windupSeconds: 0.4,
  recoverySeconds: 0.8,
  detectionRadius: 12,
  stopDistance: 1.1,
  repathSeconds: 0.4,
};

export const rangedCrawler: Readonly<EnemyDefinition> = {
  ...crawler, deathSound: "spitter", attackDamage: 35, attackRange: 10, stopDistance: 5, windupSeconds: 0.75, recoverySeconds: 1.5,
  projectile: { height: 0.45, speed: 6.5, lifetime: 2 },
};

export const materializeSeconds = .68;

export interface Enemy {
  materializeRemaining?: number;
  readonly id: number;
  readonly definition: Readonly<EnemyDefinition>;
  position: ActorPosition;
  health: number;
  state: "Idle" | "Pursue" | "AttackWindup" | "AttackRecovery" | "Dead";
  attackRemaining: number;
  swipeStep?: Point & { canHit: boolean };
  previous: Point;
  path: Point[];
  repathIn: number;
}

export function knockBack(enemy: Enemy, push: Point, move: (enemy: Enemy, delta: Point) => void) {
  const { x, z } = enemy.position;
  move(enemy, push);
  enemy.repathIn = 0;
  // A completely blocked push leaves the pending attack on schedule.
  if (enemy.state === "AttackWindup" && (enemy.position.x !== x || enemy.position.z !== z)) {
    enemy.attackRemaining = enemy.definition.windupSeconds;
  }
}

export interface DamageEvent {
  enemy: Enemy;
  amount: number;
  critical: boolean;
}

export function createEnemies(
  spawns: readonly Point[],
  definition = crawler,
  onDeath?: (enemy: Enemy) => void,
  onPlayerDamage?: (hit: DamageEvent) => void,
) {
  const active = new Set<Enemy>();
  let nextId = 0;
  function spawnGroup(points: readonly Point[], archetype = definition) {
    const group = new Set<Enemy>();
    for (const spawn of points) {
      const enemy: Enemy = {
        id: nextId++, definition: archetype, position: { ...spawn }, previous: { ...spawn },
        health: archetype.maxHealth, state: "Idle", attackRemaining: 0, path: [], repathIn: 0,
      };
      active.add(enemy);
      group.add(enemy);
    }
    return group;
  }
  spawnGroup(spawns);

  function damage(enemy: Enemy, amount: number, source?: "player" | "environment", critical = false) {
    if (!active.has(enemy) || !(amount > 0)) return;
    const before = enemy.health;
    enemy.health = Math.max(0, enemy.health - amount);
    if (source === "player") onPlayerDamage?.({ enemy, amount: before - enemy.health, critical });
    if (enemy.health === 0) {
      enemy.state = "Dead";
      enemy.attackRemaining = 0;
      enemy.path.length = 0;
      active.delete(enemy);
      onDeath?.(enemy);
    } else if (source === "player" && enemy.state === "Idle") {
      enemy.state = "Pursue";
    }
  }

  return { active, damage, spawnGroup };
}
