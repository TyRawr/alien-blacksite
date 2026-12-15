import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { Pickup } from "../game-core/loot";

export function createPickupView(scene: Scene) {
  const nodes = new Map<Pickup, TransformNode>();
  function material(name: string, color: Color3) {
    const mat = new StandardMaterial(name, scene);
    mat.disableLighting = true;
    mat.emissiveColor = color;
    return mat;
  }
  const colors = {
    health: material("health", new Color3(0.25, 1, 0.56)),
    ammo: material("ammo", new Color3(1, 0.76, 0.15)),
    energy: material("energy", new Color3(0.2, 0.85, 1)),
  };
  const backing = material("pickup backing", new Color3(0.025, 0.06, 0.1));

  return (active: ReadonlySet<Pickup>) => {
    for (const [pickup, node] of nodes) {
      if (active.has(pickup)) continue;
      node.dispose();
      nodes.delete(pickup);
    }
    for (const pickup of active) {
      if (nodes.has(pickup)) continue;
      const { type } = pickup.definition;
      const node = new TransformNode(`pickup-${type}`, scene);
      nodes.set(pickup, node);
      node.position.set(pickup.position.x, 0.52, pickup.position.z);
      node.billboardMode = TransformNode.BILLBOARDMODE_ALL;
      function bar(width: number, height: number, x = 0, y = 0, angle = 0, base = false) {
        const mesh = CreateBox(type, { width, height, depth: 0.06 }, scene);
        mesh.parent = node;
        mesh.position.set(x, y, base ? 0 : -0.07);
        mesh.rotation.z = angle;
        mesh.material = base ? backing : colors[type];
        mesh.isPickable = false;
      }
      bar(0.72, 0.72, 0, 0, 0, true);
      if (type === "health") {
        bar(0.56, 0.18);
        bar(0.18, 0.56);
      } else if (type === "ammo") {
        for (const x of [-0.2, 0, 0.2]) {
          bar(0.13, 0.36, x, -0.05);
          bar(0.09, 0.08, x, 0.2);
        }
      } else {
        bar(0.14, 0.35, -0.06, 0.13, -0.55);
        bar(0.36, 0.11);
        bar(0.14, 0.35, 0.06, -0.13, -0.55);
      }
    }
  };
}
