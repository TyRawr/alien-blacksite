import { canOccupy } from "./collision";
import type { createEnemies, Enemy, EnemyDefinition } from "./enemies";
import { distance, type createNavigation } from "./navigation";
import type { createPlayer } from "./player";
import { lockdownBlocks, type Block, type Point, type Room } from "./room";

export interface EncounterDefinition {
  id: string;
  delay: number;
  waves: readonly { archetype: Readonly<EnemyDefinition>; first?: Readonly<EnemyDefinition>; quantity: number }[];
}

export function createWaves(
  room: Room, definition: EncounterDefinition, navigation: ReturnType<typeof createNavigation>,
  enemies: ReturnType<typeof createEnemies>, group: Set<Enemy>, solids: Block[],
  onClear: (room: Room) => void,
) {
  const gates = lockdownBlocks(room);
  const slots = room.enemySpawns.filter(p =>
    Math.abs(p.x - room.origin.x) < room.width / 2 && Math.abs(p.z - room.origin.z) < room.depth / 2 &&
    definition.waves.every(w => canOccupy(p, Math.max(w.archetype.radius, w.first?.radius ?? 0), navigation.solids)) &&
    navigation.route(room.playerSpawn, p).length);
  if (!slots.length || !definition.waves.length || definition.delay < 0 ||
      !Number.isFinite(definition.delay) ||
      definition.waves.some(w => !Number.isSafeInteger(w.quantity) || w.quantity <= 0)) {
    throw new Error(`Invalid encounter ${definition.id}`);
  }

  let phase: "NotStarted" | "Active" | "BetweenWaves" | "Cleared" = "NotStarted";
  let wave = 0;
  let pending = 0;
  let timer = 0;

  function step(player: ReturnType<typeof createPlayer>, previous: Point, seconds: number) {
    timer = Math.max(0, timer - seconds);
    if (phase === "Cleared") return;
    if (phase === "NotStarted") {
      // Both endpoints of the interpolated player movement must clear the gates.
      if (!canOccupy(player.position, player.radius, gates) ||
          !canOccupy(previous, player.radius, gates)) return;
      solids.push(...gates);
    }
    if (phase !== "Active") {
      if (timer > 1e-10) return;
      phase = "Active";
      pending = definition.waves[wave++].quantity;
    }
    const current = definition.waves[wave - 1];
    for (const slot of slots) {
      if (!pending) break;
      const archetype = pending === current.quantity ? current.first ?? current.archetype : current.archetype;
      if (distance(slot, player.position) < player.radius + archetype.radius ||
          [...group].some(e => distance(slot, e.position) < e.definition.radius + archetype.radius)) continue;
      for (const enemy of enemies.spawnGroup([slot], archetype)) group.add(enemy);
      pending--;
    }
  }

  function afterDamage() {
    if (phase !== "Active" || pending || group.size) return;
    if (wave < definition.waves.length) {
      phase = "BetweenWaves";
      timer = definition.delay;
    } else {
      phase = "Cleared";
      timer = 2;
      solids.splice(solids.length - gates.length, gates.length);
      onClear(room);
    }
  }

  return {
    step, afterDamage,
    leave() { if (phase === "Cleared") timer = 0; },
    get barriers() { return phase === "Active" || phase === "BetweenWaves" ? gates : undefined; },
    get status() { return { phase, wave, total: definition.waves.length, remaining: group.size + pending, timer }; },
  };
}
