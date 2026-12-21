import { markWall } from "./player-highlight";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { rotate, rotatedSize, type Room } from "../game-core/room";

// One strip per solid north/south wall. Gaps in Combat stay dark.
const fixtures: Record<string, { color: Color3; length: number; segments: boolean[] }> = {
  entry: { color: new Color3(0.44, 0.82, 1), length: 4.8, segments: [true, true, true] },
  combat: { color: new Color3(1, 0.81, 0.56), length: 4, segments: [true, false, true, true, false] },
  final: { color: new Color3(1, 0.31, 0.12), length: 1.8, segments: [true, true] },
};

export function addAtmosphere(room: Room, floor: Mesh) {
  const fixture = fixtures[room.lightingPreset ?? room.id];
  if (!fixture) return;
  const scene = floor.getScene();
  const { length, segments, color } = fixture;
  const housing = new StandardMaterial(`housing-${room.id}`, scene);
  housing.diffuseColor = new Color3(0.09, 0.13, 0.17);
  const lamp = new StandardMaterial(`strip-${room.id}`, scene);
  lamp.disableLighting = true;
  lamp.emissiveColor = color;
  markWall(housing);
  markWall(lamp);

  const pitch = length / segments.length;
  const local = rotatedSize(room, room.rotation);
  for (const side of [1, -1]) {
    const offset = rotate({
      x: -side * local.width * 0.2, z: side * (local.depth / 2 - room.wallThickness),
    }, room.rotation);
    const x = room.origin.x + offset.x;
    const z = room.origin.z + offset.z;
    const base = CreateBox("strip-housing", {
      width: length + 0.2, depth: room.wallThickness, height: 0.08,
    }, scene);
    base.position.set(x, room.wallHeight * 0.81, z);
    // Recess the housing halfway and turn its lit side into the room.
    base.rotation.x = -side * Math.PI / 2;
    base.rotation.y = -room.rotation * Math.PI / 180;
    base.material = housing;
    base.isPickable = false;
    segments.forEach((lit, i) => {
      if (!lit) return;
      const panel = CreateBox("strip-panel", {
        width: pitch - 0.1, depth: room.wallThickness * 0.62, height: 0.05,
      }, scene);
      panel.parent = base;
      panel.position.set((i + 0.5) * pitch - length / 2, 0.065, 0);
      panel.material = lamp;
      panel.isPickable = false;
    });

    // Only the north fixture spills onto the floor. Leave actors and signals unchanged.
    if (side === 1) {
      const pool = new PointLight(`pool-${room.id}`, new Vector3(x, room.wallHeight + 1, z), scene);
      pool.includedOnlyMeshes.push(floor);
      pool.diffuse = color;
      pool.specular = Color3.Black();
      pool.range = 5.5;
      pool.intensity = 0.95;
    }
  }
}
