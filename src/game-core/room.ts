import type { LootDefinition } from "./loot";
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

export const roomGrid = { cellSize: 1, doorWidth: 3, wallHeight: 2.4, verticalEnvelope: 4 } as const;
export const cabinet = { height: 0.92, walkable: true } as const;
export const rotations = [0, 90, 180, 270] as const;
export type Rotation = typeof rotations[number];

// Positive quarter turns take east (+X) toward north (+Z).
export function rotate({ x, z }: Point, rotation: Rotation): Point {
  switch (rotation) {
    case 0: return { x, z };
    case 90: return { x: -z, z: x };
    case 180: return { x: -x, z: -z };
    case 270: return { x: z, z: -x };
    default: throw new RangeError("Expected a quarter turn in degrees");
  }
}

export function rotatedSize({ width, depth }: Pick<Block, "width" | "depth">, rotation: Rotation) {
  return rotation === 90 || rotation === 270 ? { width: depth, depth: width } : { width, depth };
}

export interface Socket extends Point {
  type?: "door" | "transition";
  id: string;
  facing: keyof typeof opposite;
  width: number;
  entry: Point;
}

export const stepHeight = 0.3;
export interface Surface extends Block {
  rotation?: Rotation;
  kind: "platform" | "step" | "ramp";
}

// Recover the authored extents before rotating the shared Rapier/Babylon wedge.
export function rampVertices(surface: Surface) {
  const { height, rotation = 0 } = surface;
  const { width, depth } = rotatedSize(surface, rotation);
  const x = width / 2, z = depth / 2;
  const vertices = new Float32Array([
    -x, 0, -z, x, 0, -z, x, height, -z,
    -x, 0, z, x, 0, z, x, height, z,
  ]);
  for (let i = 0; i < vertices.length; i += 3) {
    const point = rotate({ x: vertices[i], z: vertices[i + 2] }, rotation);
    vertices[i] = point.x;
    vertices[i + 2] = point.z;
  }
  return vertices;
}

export interface RoomTemplate {
  surfaces?: readonly Surface[];
  encounter?: EncounterDefinition;
  transition?: Point & { radius: number };
  extraction?: Point & { radius: number };
  id: string;
  width: number;
  depth: number;
  wallThickness: number;
  wallHeight: number;
  obstacles: readonly (Block & { vaultable?: boolean; walkable?: boolean })[];
  sockets: readonly Socket[];
  playerSpawn: Point;
  enemySpawns: readonly Point[];
  lootSpawns?: readonly Point[];
}

export interface Room extends RoomTemplate {
  lightingPreset?: "entry" | "combat" | "final";
  mandatoryEncounter?: boolean;
  initialLoot?: LootDefinition;
  instanceId: string;
  rotation: Rotation;
  origin: Point;
  sockets: readonly (Socket & { open: boolean })[];
}

const directions = ["east", "north", "west", "south"] as const;

export function instantiateRoom(template: RoomTemplate | Room, origin: Point = { x: 0, z: 0 },
  rotation: Rotation = 0): Room {
  if (![origin.x, origin.z].every(n => Number.isSafeInteger(n / roomGrid.cellSize))) {
    throw new RangeError("Room origin must lie on the placement grid");
  }
  // A preview instance can itself be repositioned or turned again.
  const from = "origin" in template ? template.origin : { x: 0, z: 0 };
  const previous = "rotation" in template ? template.rotation : 0;
  const orientation = (previous + rotation) % 360 as Rotation;
  const transform = <T extends Point>(p: T) => {
    const local = rotate({ x: p.x - from.x, z: p.z - from.z }, rotation);
    return { ...p, x: origin.x + local.x, z: origin.z + local.z };
  };
  const block = <T extends Block>(b: T) => ({ ...transform(b), ...rotatedSize(b, rotation) });
  const size = rotatedSize(template, rotation);
  return {
    ...template, ...size, rotation: orientation,
    instanceId: origin.x !== 0 || origin.z !== 0 || orientation !== 0
      ? `${template.id}@${origin.x},${origin.z}/${orientation}` : template.id,
    origin: { ...origin },
    surfaces: template.surfaces?.map(s => ({
      ...block(s), rotation: ((s.rotation ?? 0) + rotation) % 360 as Rotation,
    })),
    obstacles: template.obstacles.map(block),
    sockets: template.sockets.map(s => ({
      ...transform(s), entry: transform(s.entry), open: false,
      facing: directions[(directions.indexOf(s.facing) + rotation / 90) % 4],
    })),
    transition: template.transition && transform(template.transition),
    extraction: template.extraction && transform(template.extraction),
    playerSpawn: transform(template.playerSpawn),
    enemySpawns: template.enemySpawns.map(transform),
    lootSpawns: template.lootSpawns?.map(transform),
  };
}

// Existing sockets are ordinary ground-level doors. Floor transitions are separate.
export function compatibleDoors(a: Socket, b: Socket) {
  return (a.type ?? "door") === "door" && (b.type ?? "door") === "door" &&
    opposite[a.facing] === b.facing && a.width === b.width;
}

// Given a world socket and a local socket, translate the second room without rotating it.
export function alignedOrigin(world: Socket, local: Socket): Point {
  if (!compatibleDoors(world, local)) {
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
  wallHeight: roomGrid.wallHeight,
  obstacles: [
    { x: -5, z: -3, width: 2, depth: 5, ...cabinet },
    { x: -2, z: 4, width: 5, depth: 2, ...cabinet },
    { x: 4, z: 2, width: 2, depth: 4, ...cabinet },
    { x: 3, z: -5, width: 4, depth: 1.5, ...cabinet },
  ],
  sockets: [
    { id: "west", facing: "west", x: -10, z: 2, width: roomGrid.doorWidth, entry: { x: -8, z: 2 } },
    { id: "east", facing: "east", x: 10, z: -2, width: roomGrid.doorWidth, entry: { x: 8, z: -2 } },
  ],
  playerSpawn: { x: 7, z: -7 },
  enemySpawns: [{ x: -7, z: 7 }, { x: -7, z: -7 }, { x: 7, z: 7 }],
};

export const testRoom = instantiateRoom(combatTemplate);
