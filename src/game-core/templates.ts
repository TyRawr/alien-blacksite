import { crawler } from "./enemies";
import { combatTemplate, type RoomTemplate } from "./room";

export const templates: readonly RoomTemplate[] = [
  {
    id: "entry", width: 16, depth: 14, wallThickness: 0.4, wallHeight: 0.6,
    playerSpawn: { x: -6, z: -4 },
    enemySpawns: [],
    obstacles: [
      { x: -2, z: 2, width: 2, depth: 5, height: 1.5 },
      { x: 2, z: -2, width: 4, depth: 2, height: 1.5 },
    ],
    sockets: [{ facing: "east", x: 8, z: 0, width: 3, entry: { x: 6, z: 0 } }],
    lootSpawns: [{ x: -5, z: 4 }],
  },
  {
    ...combatTemplate,
    enemySpawns: [...combatTemplate.enemySpawns, { x: -1, z: -7 }, { x: 7, z: 0 }, { x: -2, z: 0 }],
    encounter: { id: "standard", delay: 2, waves: [3, 5].map(quantity => ({ archetype: crawler, quantity })) },
  },
  {
    id: "final", width: 24, depth: 22, wallThickness: 0.4, wallHeight: 0.6,
    extraction: { x: 9, z: 0, radius: 1.5 },
    playerSpawn: { x: -10, z: 0 },
    enemySpawns: [{ x: -3, z: 8 }, { x: -3, z: -8 }, { x: 9, z: 7 }, { x: 9, z: -7 },
      { x: 0, z: 0 }, { x: 7, z: 0 }, { x: -7, z: 6 }, { x: -7, z: -6 }, { x: 3, z: -8 }],
    encounter: { id: "final", delay: 2, waves: [4, 6, 8].map(quantity => ({ archetype: crawler, quantity })) },
    obstacles: [
      { x: -5, z: 0, width: 2, depth: 6, height: 1.5 },
      { x: 0, z: 5, width: 4, depth: 2, height: 1.5 },
      { x: 0, z: -5, width: 4, depth: 2, height: 1.5 },
      { x: 5, z: 3, width: 2, depth: 3, height: 1.5 },
      { x: 5, z: -3, width: 2, depth: 3, height: 1.5 },
    ],
    sockets: [{ facing: "west", x: -12, z: 0, width: 3, entry: { x: -10, z: 0 } }],
  },
];
