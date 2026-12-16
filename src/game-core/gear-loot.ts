import { createFloorRandom, generationVersions } from "./generation";
import type { createResources } from "./resources";
import type { Location } from "./backpack";
import type { InventoryItem } from "./inventory";
import type { createLoadout } from "./loadout";
import type { Block, Point, Room } from "./room";
import { canOccupy, segmentBlocked } from "./collision";
import { distance, type createNavigation } from "./navigation";
import { ticksPerSecond } from "./time";

const equipment = ["helmet", "vest", "boots", "energyCore", "relay", "optic", "pistol", "blade", "rifle"] as const;
export const gearRules = {
  range: 1.8, highlightRange: 8, holdTicks: Math.round(0.5 * ticksPerSecond),
  enemyChance: 0.1,
  enemyTable: [...equipment, "fieldKit"],
} as const;

export function gearRandom(seed = 0, floorIndex = 0) {
  return createFloorRandom({
    ...generationVersions, expeditionSeed: (seed ^ 0x61a84bfd) >>> 0, floorIndex,
  }).random;
}

export interface GroundItem {
  position: Point;
  item: InventoryItem;
  crate: boolean;
  playerDropped?: boolean;
}

type Navigation = ReturnType<typeof createNavigation>;
export function lootName({ crate, item }: GroundItem) {
  if (crate) return "Supply crate";
  const name = item.definition.replace(/[A-Z]/g, c => " " + c.toLowerCase());
  return "instanceId" in item ? item.rarity + " " + name : name + (item.quantity > 1 ? " ×" + item.quantity : "");
}

export function createGearLoot(loadout: ReturnType<typeof createLoadout>, random: () => number,
  award?: ReturnType<typeof createResources>["award"]) {
  const { bag } = loadout;
  const active = new Set<GroundItem>();
  let collected = 0;
  let pending: GroundItem | undefined;
  let released = false;
  let ticks = 0;
  let message = "";
  let remaining = 0;

  function spawn(position: Point, source: "crate" | "optional" | "enemy") {
    const table = source === "enemy" ? gearRules.enemyTable : equipment;
    const key = table[Math.floor(random() * table.length)];
    const item = key === "fieldKit" ? { definition: key, quantity: 1 } : bag.make(key, random);
    active.add({ position: { x: position.x, z: position.z }, crate: source === "crate", item });
  }
  function supply(room: Room, nav: Navigation) {
    const start = room.playerSpawn;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const point = { x: start.x + dx * 1.5, z: start.z + dz * 1.5 };
      if (canOccupy(point, 0.45, nav.solids) && !segmentBlocked(start, point, nav.solids) &&
          nav.route(start, point).length) return spawn(point, "crate");
    }
    spawn(start, "crate");
  }
  function drop(point: Point, room: Room, nav: Navigation) {
    if (random() < gearRules.enemyChance && canOccupy(point, 0.4, nav.solids) &&
        nav.route(room.playerSpawn, point).length) spawn(point, "enemy");
  }
  function dropFromInventory(from: Location, player: Point, solids: readonly Block[]) {
    // Prefer separate, visible spots close enough to recover immediately.
    const nearby = [...active].filter(g => distance(g.position, player) < gearRules.range + 1);
    let position: Point | undefined;
    let best = -1;
    for (const radius of [1, 1.65, 0.5, 0]) {
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const point = { x: player.x + radius * Math.cos(angle), z: player.z + radius * Math.sin(angle) };
        if (!canOccupy(point, .35, solids) || segmentBlocked(player, point, solids)) continue;
        const gap = nearby.reduce((min, g) => Math.min(min, distance(point, g.position)), .85);
        if (gap > best) { best = gap; position = point; }
        if (best === .85) break;
      }
      if (best === .85) break;
    }
    if (!position) return "No clear ground nearby";
    let item: InventoryItem;
    if (typeof from === "number") {
      const gear = bag.equipped.get(from);
      if (!gear) return "Empty slot";
      item = gear;
      bag.equipped.delete(from);
    } else {
      const source = bag.pack.slots.find(s => s.x === from.x && s.y === from.y);
      if (!source) return "Item unavailable";
      item = bag.pack.remove(from.x, from.y, "quantity" in source.item ? source.item.quantity : 1);
    }
    const entry = { item, position, crate: false, playerDropped: true };
    active.add(entry);
    message = "";
    return "Dropped " + lootName(entry);
  }

  function reachable(entry: GroundItem, player: Point, solids: readonly Block[]) {
    return active.has(entry) && distance(player, entry.position) <= gearRules.range &&
      !segmentBlocked(player, entry.position, solids);
  }
  function nearest(player: Point, solids: readonly Block[], cursor = player) {
    let best: GroundItem | undefined;
    let score = Infinity;
    for (const entry of active) {
      if (!reachable(entry, player, solids)) continue;
      const d = distance(entry.position, cursor);
      if (d < score) { best = entry; score = d; }
    }
    return best;
  }
  function cancel() {
    pending = undefined;
    ticks = 0;
    released = false;
  }
  function equippable(entry: GroundItem) {
    return !entry.crate && bag.compatible(entry.item).length > 0;
  }
  function step(player: Point, solids: readonly Block[], objective: boolean) {
    if (remaining > 0 && --remaining === 0) message = "";
    if (!pending) return;
    if (objective || !reachable(pending, player, solids)) return cancel();
    const entry = pending;
    const item = entry.item;
    const equip = equippable(entry) && !released;
    if (equip && ++ticks < gearRules.holdTicks) return;
    cancel();
    remaining = ticksPerSecond;
    if (entry.crate) {
      entry.crate = false;
      if ("instanceId" in item) award?.("crate", item.instanceId);
      message = "Crate opened";
      return;
    }
    if (equip && "instanceId" in item) {
      if (!bag.equipDrop(item)) { message = "Backpack full · cannot stow equipped gear"; return; }
      loadout.reconcile();
    } else {
      const unplaced = bag.pack.add(item);
      if (unplaced) {
        if ("quantity" in item) {
          if (item.securedQuantity) item.securedQuantity = Math.max(0, item.securedQuantity - (item.quantity - unplaced));
          item.quantity = unplaced;
        }
        message = "Backpack full";
        return;
      }
    }
    active.delete(entry);
    if (!entry.playerDropped) {
      collected++;
      if ("instanceId" in item && (item.rarity === "rare" || item.rarity === "epic" || item.rarity === "legendary"))
        award?.("rareLoot", item.instanceId);
    }
    message = (equip ? "Equipped " : "Collected ") + lootName(entry);
  }
  return {
    active, supply, drop, dropFromInventory, spawn, nearest, step, cancel, equippable,
    press(entry?: GroundItem) { if (!pending && entry) pending = entry; },
    release() { if (pending) released = true; },
    get pending() { return pending; },
    get progress() { return ticks / gearRules.holdTicks; },
    get collected() { return collected; },
    get message() { return message; },
  };
}
