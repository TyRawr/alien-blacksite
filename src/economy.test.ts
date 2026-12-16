import { createRoomGraph } from "./game-core/room-graph";
import { expect, test } from "vitest";
import { generateFloor } from "./expedition";
import { createGearLoot, gearRandom, gearRules } from "./game-core/gear-loot";
import { createLoadout } from "./game-core/loadout";
import { createProjectiles } from "./game-core/projectiles";
import { createFloorRandom, generationVersions } from "./game-core/generation";
import { emptyBalance, rewards } from "./game-core/resources";

// Gross offers assuming reachable kills, both crates and unlimited collection.
// Clear each branch after its parent. No sales, dismantling or combat simulation.
function sample(seed: number, branches: boolean) {
  const balance = emptyBalance();
  const loadout = createLoadout(createProjectiles());
  let kills = 0, drops = 0, optional = 0;
  const weapons: string[] = [];
  for (const floorIndex of [0, 1]) {
    const { rooms } = generateFloor(seed, floorIndex);
    const random = gearRandom(seed, floorIndex);
    const gear = createGearLoot(loadout, random);
    function offer(source: "crate" | "enemy" | "optional") {
      gear.spawn(rooms[0].playerSpawn, source);
      const [{ item }] = gear.active;
      gear.active.clear();
      if (!("instanceId" in item)) return;
      if (["rare", "epic", "legendary"].includes(item.rarity!)) balance.cores += rewards.rareLoot.cores;
      if (["epic", "legendary"].includes(item.rarity!) && ["rifle", "blade", "pistol"].includes(item.definition))
        weapons.push(`${floorIndex + 1} ${source} ${item.rarity} ${item.definition}`);
    }
    offer("crate");
    balance.scrap += rewards.crate.scrap;
    const floor = createFloorRandom({ ...generationVersions, expeditionSeed: seed, floorIndex });
    const graph = createRoomGraph(floor.random, floorIndex ? "extraction" : "transition");
    const route = graph.requiredPath.flatMap(id => [id, ...graph.edges
      .filter(e => e.from === id && !graph.requiredPath.includes(e.to)).map(e => e.to)]);
    for (const id of route) {
      const room = rooms.find(r => r.instanceId === id)!;
      if (!room.encounter || (!branches && room.initialLoot)) continue;
      if (room.initialLoot) {
        optional++;
        offer("optional");
        balance.scrap += rewards.exploration.scrap;
      }
      if (room.mandatoryEncounter) balance.credits += rewards.objective.credits;
      if (room.encounter.waves.length > 1) balance.cores += rewards.difficult.cores;
      for (const wave of room.encounter.waves) {
        kills += wave.quantity;
        for (let i = 0; i < wave.quantity; i++) if (random() < gearRules.enemyChance) {
          drops++;
          offer("enemy");
        }
      }
    }
  }
  balance.credits += rewards.extraction.credits;
  balance.cores += rewards.extraction.cores;
  return { seed, optional, kills, drops, ...balance, weapons };
}

test("only the common pistol and knife are equipped, with the pistol ready", () => {
  const shots = createProjectiles();
  const { bag, selected } = createLoadout(shots);
  expect(selected).toBe(2);
  expect(shots.ammo.magazine).toBe(12);
  expect(bag.pack.slots).toHaveLength(0);
  expect([...bag.equipped].map(([slot, item]) => [slot, item.definition]))
    .toEqual([[2, "pistol"], [3, "blade"]]);
  for (const item of bag.equipped.values())
    expect(item).toMatchObject({ rarity: "common", attributes: {} });
});

test("compare two-floor rewards with and without optional rooms", () => {
  let directDrops = 0, fullDrops = 0;
  for (const seed of [0, 1, 3, 11, 42, 12345, 0x80000000, 0xffffffff]) {
    const direct = sample(seed, false);
    const full = sample(seed, true);
    directDrops += direct.drops;
    fullDrops += full.drops;
    expect(direct.scrap).toBe(6);
    expect(direct.cores).toBeGreaterThanOrEqual(4);
    expect(direct.credits).toBeGreaterThanOrEqual(125);
    console.info(JSON.stringify([direct, full]));
    expect(full.credits).toBe(direct.credits);
    expect(full.scrap).toBe(direct.scrap + full.optional * rewards.exploration.scrap);
  }
  expect([directDrops, fullDrops]).toEqual([32, 42]);
}, 30000);
