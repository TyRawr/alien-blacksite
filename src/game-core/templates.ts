import { crawler, rangedCrawler } from "./enemies";
import { cabinet, combatTemplate, roomGrid, type RoomTemplate } from "./room";

export const templates: readonly RoomTemplate[] = [
  {
    id: "entry", width: 16, depth: 14, wallThickness: 0.4, wallHeight: roomGrid.wallHeight,
    playerSpawn: { x: -6, z: -4 },
    enemySpawns: [],
    surfaces: [
      { kind: "ramp", x: 1, z: 4, width: 2, depth: 2.4, height: 0.75 },
      { kind: "platform", x: 3.25, z: 4, width: 2.5, depth: 2.4, height: 0.75 },
      { kind: "step", x: 4.8, z: 4, width: 0.6, depth: 2.4, height: 0.5 },
      { kind: "step", x: 5.4, z: 4, width: 0.6, depth: 2.4, height: 0.25 },
    ],
    obstacles: [
      { x: -2, z: 2, width: 2, depth: 5, ...cabinet },
      { x: 2, z: -2, width: 4, depth: 2, ...cabinet },
      { x: -5.2, z: -1.9, width: 3, depth: 0.5, height: 1, vaultable: true },
    ],
    sockets: [{ id: "east", facing: "east", x: 8, z: 0, width: roomGrid.doorWidth, entry: { x: 6, z: 0 } }],
    lootSpawns: [{ x: -5, z: 4 }],
  },
  {
    ...combatTemplate,
    enemySpawns: [...combatTemplate.enemySpawns, { x: -1, z: -7 }, { x: 7, z: 0 }, { x: -2, z: 0 }],
    encounter: { id: "standard", delay: 2, waves: [
      { archetype: crawler, first: rangedCrawler, quantity: 3 },
      { archetype: crawler, quantity: 5 },
    ] },
  },
  {
    id: "final", width: 24, depth: 22, wallThickness: 0.4, wallHeight: roomGrid.wallHeight,
    extraction: { x: 9, z: 0, radius: 1.5 },
    playerSpawn: { x: -10, z: 0 },
    enemySpawns: [{ x: -3, z: 8 }, { x: -3, z: -8 }, { x: 9, z: 7 }, { x: 9, z: -7 },
      { x: 0, z: 0 }, { x: 7, z: 0 }, { x: -7, z: 6 }, { x: -7, z: -6 }, { x: 3, z: -8 }],
    encounter: { id: "final", delay: 2, waves: [4, 6, 8].map(quantity => ({ archetype: crawler, quantity })) },
    obstacles: [
      { x: -5, z: 0, width: 2, depth: 6, ...cabinet },
      { x: 0, z: 5, width: 4, depth: 2, ...cabinet },
      { x: 0, z: -5, width: 4, depth: 2, ...cabinet },
      { x: 5, z: 3, width: 2, depth: 3, ...cabinet },
      { x: 5, z: -3, width: 2, depth: 3, ...cabinet },
    ],
    sockets: [{ id: "west", facing: "west", x: -12, z: 0, width: roomGrid.doorWidth, entry: { x: -10, z: 0 } }],
  },
];

// Generation only. The extra opening clears the north strip and the central cover.
export const junction: RoomTemplate = {
  ...templates[1], id: "junction",
  sockets: [...templates[1].sockets, {
    id: "north", facing: "north", x: 2, z: 10, width: roomGrid.doorWidth, entry: { x: 2, z: 8 },
  }],
};
