import type { createSprint } from "./energy";
import { canOccupy, segmentBlocked } from "./collision";
import { distance, type createNavigation } from "./navigation";
import type { Player } from "./player";
import type { createProjectiles } from "./projectiles";
import type { Block, Point, Room } from "./room";

export interface LootDefinition {
  type: "ammo" | "health" | "energy";
  amount: number;
}

export interface Pickup {
  definition: LootDefinition;
  position: Point;
}

export const enemyLoot: {
  radius: number;
  table: readonly { chance: number; drop: LootDefinition | null }[];
} = {
  radius: 0.8,
  table: [
    { chance: 60, drop: null },
    { chance: 20, drop: { type: "ammo", amount: 30 } },
    { chance: 12, drop: { type: "health", amount: 25 } },
    { chance: 8, drop: { type: "energy", amount: 25 } },
  ],
};

export function createLoot(random: () => number, config = enemyLoot) {
  const active = new Set<Pickup>();
  let collected = 0;
  let feedback: { type: LootDefinition["type"]; amount: number; seconds: number } | undefined;

  function drop(position: Point, room: Room, nav: ReturnType<typeof createNavigation>) {
    const roll = random();
    let threshold = 0;
    const definition = config.table.find(row => roll < (threshold += row.chance) / 100)?.drop;
    if (!definition) return;
    // The icon fits inside the Crawler footprint. Check reachability with doors closed.
    if (!canOccupy(position, 0.4, nav.solids) || !nav.route(room.playerSpawn, position).length) return;
    active.add({ definition, position: { ...position } });
  }

  function step(seconds: number, player: Player, shots: ReturnType<typeof createProjectiles>,
    energy: ReturnType<typeof createSprint>["energy"], solids: readonly Block[]) {
    if (player.health <= 0) return;
    if (feedback && (feedback.seconds -= seconds) <= 0) feedback = undefined;
    for (const pickup of active) {
      if (distance(player.position, pickup.position) > config.radius ||
          segmentBlocked(player.position, pickup.position, solids)) continue;
      const { type, amount } = pickup.definition;
      const available = type === "health" ? player.maxHealth - player.health
        : type === "ammo" ? shots.primary.maxReserve - shots.primaryAmmo.reserve
        : energy.maximum - energy.current;
      const gain = Math.min(amount, available);
      if (gain <= 1e-10) continue;
      if (type === "health") player.health += gain;
      else if (type === "ammo") shots.primaryAmmo.reserve += gain;
      else energy.current += gain;
      active.delete(pickup);
      collected++;
      feedback = { type, amount: gain, seconds: 1.5 };
    }
  }

  return { active, drop, step, get collected() { return collected; }, get feedback() { return feedback; } };
}
