import type { createSprint } from "./energy";
import { canOccupy, segmentBlocked } from "./collision";
import { distance, type createNavigation } from "./navigation";
import type { Player } from "./player";
import { sidearm, type createProjectiles } from "./projectiles";
import type { Block, Point, Room } from "./room";

export interface LootDefinition {
  type: "ammo" | "health" | "energy";
  amount: number;
}

export interface Pickup {
  definition: LootDefinition;
  reserve?: "primary" | "pistol";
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

export function createLoot(random: () => number, player: Player,
  shots: ReturnType<typeof createProjectiles>, energy: ReturnType<typeof createSprint>["energy"],
  equipped: ReadonlyMap<number, unknown>, config = enemyLoot) {
  const noDrop = config.table.find(row => !row.drop)?.chance ?? 0;
  function need(current: number, maximum: number) {
    return maximum - current > 1e-10 ? (maximum - current) / maximum : 0;
  }
  const active = new Set<Pickup>();
  let collected = 0;
  let feedback: { type: LootDefinition["type"]; amount: number; seconds: number } | undefined;

  function drop(position: Point, room: Room, nav: ReturnType<typeof createNavigation>) {
    const roll = random();
    if (roll < noDrop / 100) return;
    const primary = equipped.has(0) || equipped.has(1) ? need(shots.primaryAmmo.reserve, shots.primary.maxReserve) : 0;
    const pistol = equipped.has(2) ? need(shots.pistolAmmo.reserve, sidearm.maxReserve) : 0;
    const deficits = {
      ammo: Math.max(primary, pistol),
      health: need(player.health, player.maxHealth),
      energy: need(energy.current, energy.maximum),
    };
    // Redistribute the successful roll without consuming another random number.
    const options = config.table.flatMap(({ chance, drop }) =>
      drop && deficits[drop.type] > 0 ? [{ drop, weight: chance * deficits[drop.type] }] : []);
    const total = options.reduce((sum, option) => sum + option.weight, 0);
    if (total <= 0) return;
    const target = (roll * 100 - noDrop) * total / (100 - noDrop);
    let cumulative = 0;
    const definition = options.find(option => (cumulative += option.weight) > target)?.drop;
    if (!definition) return;
    // The icon fits inside the Crawler footprint. Check reachability with doors closed.
    if (!canOccupy(position, 0.4, nav.solids) || !nav.route(room.playerSpawn, position).length) return;
    const pickup: Pickup = { definition, position: { ...position } };
    if (definition.type === "ammo") pickup.reserve = pistol > primary ? "pistol" : "primary";
    active.add(pickup);
  }

  function step(seconds: number, solids: readonly Block[]) {
    if (player.health <= 0) return;
    if (feedback && (feedback.seconds -= seconds) <= 0) feedback = undefined;
    for (const pickup of active) {
      if (distance(player.position, pickup.position) > config.radius ||
          segmentBlocked(player.position, pickup.position, solids)) continue;
      const { type, amount } = pickup.definition;
      const pistol = pickup.reserve === "pistol";
      const ammo = pistol ? shots.pistolAmmo : shots.primaryAmmo;
      const maxReserve = pistol ? sidearm.maxReserve : shots.primary.maxReserve;
      const available = type === "health" ? player.maxHealth - player.health
        : type === "ammo" ? maxReserve - ammo.reserve
        : energy.maximum - energy.current;
      const gain = Math.min(amount, available);
      if (gain <= 1e-10) continue;
      if (type === "health") player.health += gain;
      else if (type === "ammo") ammo.reserve += gain;
      else energy.current += gain;
      active.delete(pickup);
      collected++;
      feedback = { type, amount: gain, seconds: 1.5 };
    }
  }

  return { active, drop, step, get collected() { return collected; }, get feedback() { return feedback; } };
}
