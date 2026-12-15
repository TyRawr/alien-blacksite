import type { EncounterDefinition } from "./waves";
export interface Point {
  x: number;
  z: number;
}

// Combat queries default to the ground plane when elevation is absent.
export type ActorPosition = Point & { y?: number };

// Centered footprint on the floor at Y = 0.
export interface Block extends Point {
  width: number;
  depth: number;
  height: number;
}

export const opposite = {
  north: "south", south: "north", east: "west", west: "east",
} as const;

export interface Socket extends Point {
  facing: keyof typeof opposite;
  width: number;
  entry: Point;
}

export const stepHeight = 0.3;
export interface Surface extends Block {
  kind: "platform" | "step" | "ramp";
}

// Local wedge rises along +X. Both physics and rendering translate by (x, 0, z).
export function rampVertices({ width, height, depth }: Block) {
  const x = width / 2, z = depth / 2;
  return new Float32Array([
    -x, 0, -z, x, 0, -z, x, height, -z,
    -x, 0, z, x, 0, z, x, height, z,
  ]);
}

export interface RoomTemplate {
  surfaces?: readonly Surface[];
  encounter?: EncounterDefinition;
  extraction?: Point & { radius: number };
  id: string;
  width: number;
  depth: number;
  wallThickness: number;
  wallHeight: number;
  obstacles: readonly (Block & { vaultable?: boolean })[];
  sockets: readonly Socket[];
  playerSpawn: Point;
  enemySpawns: readonly Point[];
  lootSpawns?: readonly Point[];
}

export interface Room extends RoomTemplate {
  instanceId: string;
  origin: Point;
  sockets: readonly (Socket & { open: boolean })[];
}

export function instantiateRoom(template: RoomTemplate, origin: Point = { x: 0, z: 0 }): Room {
  const translate = <T extends Point>(p: T) => ({ ...p, x: origin.x + p.x, z: origin.z + p.z });
  return {
    ...template,
    instanceId: template.id,
    origin: { ...origin },
    surfaces: template.surfaces?.map(translate),
    obstacles: template.obstacles.map(translate),
    sockets: template.sockets.map(s => ({ ...translate(s), entry: translate(s.entry), open: false })),
    extraction: template.extraction && translate(template.extraction),
    playerSpawn: translate(template.playerSpawn),
    enemySpawns: template.enemySpawns.map(translate),
    lootSpawns: template.lootSpawns?.map(translate),
  };
}

// Given a world socket and a local socket, translate the second room without rotating it.
export function alignedOrigin(world: Socket, local: Socket): Point {
  if (opposite[world.facing] !== local.facing || world.width !== local.width) {
    throw new Error("Doors require opposite orientations and matching widths");
  }
  return { x: world.x - local.x, z: world.z - local.z };
}

export function perimeter(room: Room): (Block & { gate?: boolean })[] {
  const { width, depth, wallThickness: t, wallHeight: height, origin } = room;
  const walls: (Block & { gate?: boolean })[] = [];
  for (const facing of ["north", "south", "east", "west"] as const) {
    const horizontal = facing === "north" || facing === "south";
    const axis = horizontal ? "x" : "z";
    const sign = facing === "north" || facing === "east" ? 1 : -1;
    const inset = sign * ((horizontal ? depth : width) - t) / 2;
    const half = horizontal ? width / 2 : depth / 2 - t;
    let cursor = origin[axis] - half;
    function segment(end: number, gate = false) {
      const length = end - cursor;
      const mid = (cursor + end) / 2;
      if (length > 0) walls.push({
        x: horizontal ? mid : origin.x + inset,
        z: horizontal ? origin.z + inset : mid,
        width: horizontal ? length : t,
        depth: horizontal ? t : length,
        height, gate,
      });
      cursor = end;
    }
    const sockets = room.sockets.filter(s => s.facing === facing).sort((a, b) => a[axis] - b[axis]);
    for (const socket of sockets) {
      segment(socket[axis] - socket.width / 2);
      const end = socket[axis] + socket.width / 2;
      if (socket.open) cursor = end;
      else segment(end, true);
    }
    segment(origin[axis] + half);
  }
  return walls;
}

// Lockdown seals only connected sockets. Preview gates are already solid.
export function lockdownBlocks(room: Room): Block[] {
  const sockets = room.sockets.filter(s => s.open).map(s => ({ ...s, open: false }));
  return perimeter({ ...room, sockets }).filter(block => block.gate);
}

export const combatTemplate: RoomTemplate = {
  id: "combat",
  width: 20,
  depth: 20,
  wallThickness: 0.4,
  wallHeight: 1.2,
  obstacles: [
    { x: -5, z: -3, width: 2, depth: 5, height: 1.5 },
    { x: -2, z: 4, width: 5, depth: 2, height: 1.5 },
    { x: 4, z: 2, width: 2, depth: 4, height: 1.5 },
    { x: 3, z: -5, width: 4, depth: 1.5, height: 1.5 },
  ],
  sockets: [
    { facing: "west", x: -10, z: 2, width: 3, entry: { x: -8, z: 2 } },
    { facing: "east", x: 10, z: -2, width: 3, entry: { x: 8, z: -2 } },
  ],
  playerSpawn: { x: 7, z: -7 },
  enemySpawns: [{ x: -7, z: 7 }, { x: -7, z: -7 }, { x: 7, z: 7 }],
};

export const testRoom = instantiateRoom(combatTemplate);
