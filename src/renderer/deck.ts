import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Point, Room } from "../game-core/room";
import { canOccupy } from "../game-core/collision";
import { distance } from "../game-core/navigation";
import { addSteam } from "./steam";
import { panelCount } from "./laboratory";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";

const grates = [2, 9, 14];

// One four-by-four panel atlas. Bake the bevels into a normal map so aiming,
// shadows and decals still use the original flat ground.
function bakeDeck() {
  const size = 512, tile = 128;
  const color = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(color.length);
  const height = new Float32Array(size * size);
  for (let i = 0; i < height.length; i++) {
    const x = i % size, y = Math.floor(i / size);
    const id = Math.floor(x / tile) + 4 * Math.floor(y / tile);
    const u = Math.abs(x % tile - 63.5), v = Math.abs(y % tile - 63.5);
    const edge = Math.max(u, v, u + v - 55);
    const grain = ((x * 17 + y * 71 + x * y) % 13) - 6;
    let shade = 210 + (id * 7 % 17) + grain;
    let relief = 1;
    let button = false;
    if (edge > 62) {
      shade = 85;
      relief = 0;
    } else if (edge > 59) {
      shade = 170;
      relief = .5;
    } else if (edge > 52 && edge < 55) {
      shade = 156;
      relief = .6;
    } else if (Math.hypot(u - 45, v - 45) < 2.5) {
      shade = 90;
      relief = .4;
    } else if (grates.includes(id) && u < 37 && v < 44) {
      const slot = u > 3 && u < 33 && v % 10 < 5;
      shade = slot ? 45 : 188;
      relief = slot ? 0 : .75;
    } else if (id === 4 || id === 11) {
      // Broken concentric tracks with alternating gates form a square labyrinth.
      const ring = Math.max(u, v);
      const gate = Math.floor(ring / 12) % 2 ? y % tile < 64 : y % tile >= 64;
      if (ring > 10 && ring < 40 && ring % 12 < 3 && !(gate && u < 8)) {
        shade = 131;
        relief = .5;
      }
    } else if (id === 7 || id === 12) {
      const r = Math.hypot(x % tile - 36, y % tile - 36);
      if (r < 13) {
        button = r < 7;
        shade = r < 10 ? 50 : 245;
        relief = button ? 1.6 : .45;
      }
    }
    // The last tile echoes the wall bays' steel sill, teal inset and paired grooves.
    if (id === 15 && u < 53 && v > 39 && v < 47) {
      color.set([42, 145, 154, 255], i * 4);
      relief = .65;
    } else {
      if (id === 15 && u < 35 && (Math.abs(v - 31) < 2 || Math.abs(v - 24) < 2)) {
        shade = 128;
        relief = .55;
      }
      color.set(button ? [255, 161, 42, 255] : [shade, shade, shade, 255], i * 4);
    }
    height[i] = relief;
  }
  for (let i = 0; i < height.length; i++) {
    const dx = (height[i - 1] ?? 0) - (height[i + 1] ?? 0);
    const dy = (height[i - size] ?? 0) - (height[i + size] ?? 0);
    const scale = 127 / Math.hypot(dx, dy, 1);
    normal.set([128 + dx * scale, 128 + dy * scale, 128 + scale, 255], i * 4);
  }
  return { color, normal, size };
}

let sheet: ReturnType<typeof bakeDeck> | undefined;

export function finishDeck(material: StandardMaterial) {
  const { color, normal, size } = sheet ??= bakeDeck();
  const texture = (pixels: Uint8Array) => {
    const map = RawTexture.CreateRGBATexture(pixels, size, size, material.getScene(), true, false);
    map.wrapU = map.wrapV = RawTexture.WRAP_ADDRESSMODE;
    return map;
  };
  material.diffuseTexture = texture(color);
  material.bumpTexture = texture(normal);
  material.bumpTexture.gammaSpace = false;
}

// Reserve a full panel between each pair of jambs. Fit the remaining
// spans independently so differences in room size never shift a threshold.
function deckAxis(room: Room, axis: "x" | "z") {
  const half = (axis === "x" ? room.width : room.depth) / 2;
  const edges = [-half];
  const doors = room.sockets.filter(s => s.open &&
    (s.facing === "north" || s.facing === "south") === (axis === "x"));
  function fill(end: number) {
    const start = edges.at(-1)!;
    if (end <= start) return;
    const count = panelCount(end - start);
    for (let i = 1; i < count; i++) edges.push(start + (end - start) * i / count);
    edges.push(end);
  }
  for (const door of doors.sort((a, b) => a[axis] - b[axis])) {
    const center = door[axis] - room.origin[axis];
    fill(center - door.width / 2);
    if (center + door.width / 2 > edges.at(-1)!) edges.push(center + door.width / 2);
  }
  fill(half);
  return edges;
}

// Walk grid boundaries in crossing order. At a corner, take one axis at a
// time so consecutive plates always share an edge, including diagonal runs.
export function routePanels(room: Room, path: readonly Point[],
  xs = deckAxis(room, "x"), zs = deckAxis(room, "z")) {
  const cols = xs.length - 1;
  const panels = new Set<number>();
  // Make turns one tile inside each connected wall. Only the threshold
  // panel should meet the wall, even when the approach is diagonal.
  const sides = new Set(room.sockets.filter(s => s.open &&
    (path.length && (distance(s, path[0]) === 0 || distance(s, path.at(-1)!) === 0))).map(s => s.facing));
  function grid(p: Point) {
    let x = p.x - room.origin.x, z = p.z - room.origin.z;
    if (p !== path[0] && p !== path.at(-1)) {
      if (sides.has("west")) x = Math.max(x, xs[1] + .01);
      if (sides.has("east")) x = Math.min(x, xs.at(-2)! - .01);
      if (sides.has("south")) z = Math.max(z, zs[1] + .01);
      if (sides.has("north")) z = Math.min(z, zs.at(-2)! - .01);
    }
    return { x, z };
  }
  function cell(value: number, edges: number[]) {
    const next = edges.findIndex(edge => edge > value);
    return next < 0 ? edges.length - 2 : Math.max(0, next - 1);
  }
  for (let i = 1; i < path.length; i++) {
    const a = grid(path[i - 1]), b = grid(path[i]);
    let x = cell(a.x, xs), z = cell(a.z, zs);
    const endX = cell(b.x, xs), endZ = cell(b.z, zs);
    const dx = b.x - a.x, dz = b.z - a.z;
    panels.add(z * cols + x);
    while (x !== endX || z !== endZ) {
      const tx = x === endX ? Infinity : (xs[dx > 0 ? x + 1 : x] - a.x) / dx;
      const tz = z === endZ ? Infinity : (zs[dz > 0 ? z + 1 : z] - a.z) / dz;
      if (tx <= tz) x += Math.sign(dx);
      else z += Math.sign(dz);
      panels.add(z * cols + x);
    }
  }
  return panels;
}

export function panelDeck(ground: Mesh, room: Room, path: readonly Point[] = [], branch?: readonly Point[]) {
  const xs = deckAxis(room, "x"), zs = deckAxis(room, "z");
  const cols = xs.length - 1, rows = zs.length - 1;
  const route = routePanels(room, path, xs, zs);
  if (branch) for (const tile of routePanels(room, branch, xs, zs)) route.add(tile);
  const blocked = [...room.obstacles, ...(room.surfaces ?? [])];
  const entry = path[0] ?? room.playerSpawn;
  let vent: Point | undefined;
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const uvs: number[] = [], colors: number[] = [];
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const onRoute = route.has(z * cols + x);
      const tile = onRoute ? 15 : (x + 4 * z) % 15;
      if (grates.includes(tile)) {
        const center = {
          x: room.origin.x + (xs[x] + xs[x + 1]) / 2,
          z: room.origin.z + (zs[z] + zs[z + 1]) / 2,
        };
        const pad = room.transition ?? room.extraction;
        if (canOccupy(center, .8, blocked) && (!pad || distance(center, pad) > pad.radius + .8) &&
            (!vent || distance(center, entry) < distance(vent, entry))) vent = center;
      }
      const n = positions.length / 3;
      for (const v of [1, 0]) for (const u of [0, 1]) {
        positions.push(xs[x + u], 0, zs[z + v]);
        normals.push(0, 1, 0);
        uvs.push((tile % 4 + u) / 4, (Math.floor(tile / 4) + v) / 4);
        if (onRoute) colors.push(.44, .56, .63, 1);
        else colors.push(.21, .28, .34, 1);
      }
      indices.push(n + 3, n + 1, n, n + 2, n + 3, n);
    }
  }
  const data = new VertexData();
  Object.assign(data, { positions, normals, indices, uvs, colors });
  data.applyToMesh(ground);
  if (vent) addSteam(ground, vent);
}
