import { shuffled, type createFloorRandom } from "./generation";
import { enemyLoot } from "./loot";
import { distance } from "./navigation";
import { createPlayer } from "./player";
import type { Room } from "./room";
import type { RoomGraph } from "./room-graph";
import { validateFloor, type placeValidatedFloor } from "./validate-floor";

type Node = RoomGraph["rooms"][number];
type Layout = ReturnType<typeof placeValidatedFloor>;

const lighting = {
  entry: "entry", transition: "entry", encounter: "combat", optional: "combat", extraction: "final",
} as const;

const rewards = enemyLoot.table.flatMap(row => row.drop ? [row.drop] : []);

function populateRoom(room: Room, node: Node, random: () => number) {
  const { role, mandatoryEncounter } = node;
  room.lightingPreset = lighting[role];
  room.mandatoryEncounter = mandatoryEncounter;
  if (role === "entry" || role === "transition") {
    room.encounter = undefined;
    room.enemySpawns = [];
    return;
  }

  const encounter = room.encounter;
  if (!encounter?.waves.length) throw new Error("missing encounter");
  const slots = shuffled([...room.enemySpawns], random);
  if (role === "optional") {
    // Reserve one authored point for a guaranteed reward, separate from live drops.
    const reward = slots.pop();
    if (!reward) throw new Error("missing reward slot");
    room.lootSpawns = [reward];
    room.initialLoot = { ...rewards[Math.floor(random() * rewards.length)] };
    encounter.waves = encounter.waves.slice(0, 1);
  }
  room.enemySpawns = slots;

  // One spare means a player camping any single slot cannot stall a wave.
  const playerRadius = createPlayer(room.playerSpawn).radius;
  for (const wave of encounter.waves) {
    const radius = Math.max(wave.archetype.radius, wave.first?.radius ?? 0);
    if (!Number.isSafeInteger(wave.quantity) || wave.quantity < 1 || wave.quantity >= slots.length)
      throw new Error("insufficient wave capacity including spare slot");
    if (slots.some((a, i) => slots.slice(i + 1).some(b => distance(a, b) < 2 * (playerRadius + radius))))
      throw new Error("player can block multiple wave slots");
  }
}

export function populateFloor(graph: RoomGraph, layout: Layout, floor: ReturnType<typeof createFloorRandom>) {
  if (layout.metadata !== floor.metadata) throw new Error("Continue the same floor stream after placement");
  // Clone separately because repeated instances share authored wave definitions.
  const rooms = layout.rooms.map(room => structuredClone(room));
  for (const room of rooms) {
    const node = graph.rooms.find(n => n.id === room.instanceId);
    if (!node) throw new Error(`Unknown room ${room.instanceId}`);
    try {
      populateRoom(room, node, floor.random);
    } catch (error) {
      throw new Error(`Population failed at ${room.instanceId}: ${error}. ${JSON.stringify(layout.metadata)}`);
    }
  }
  const populated = { ...layout, rooms };
  validateFloor(graph, populated);
  return populated;
}
