import { createFlamethrower } from "./flamethrower";
import { createLauncher } from "./launcher";
import { createPistol } from "./pistol";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { gearRules, type GroundItem } from "../game-core/gear-loot";
import { distance } from "../game-core/navigation";
import type { Point } from "../game-core/room";

export function createGearView(scene: Scene) {
  function material(color: string) {
    const mat = new StandardMaterial("loot-" + color, scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.FromHexString(color);
    return mat;
  }
  const shell = material("#243A46");
  const trim = material("#72EFFC");
  const colors = {
    common: material("#E4EBF0"), uncommon: material("#73EBA9"), rare: material("#69B6FF"),
    epic: material("#CA99FF"), legendary: material("#FFAF5B"),
  };
  function build(entry: GroundItem) {
    const { crate, item, position } = entry;
    const node = new TransformNode(crate ? "supply-crate" : "gear-drop", scene);
    node.position.set(position.x, 0, position.z);
    const color = crate ? trim : colors["instanceId" in item ? item.rarity ?? "common" : "common"];
    function box(width: number, height: number, depth: number, y: number, mat: StandardMaterial) {
      const mesh = CreateBox("loot", { width, height, depth }, scene);
      mesh.parent = node;
      mesh.position.y = y;
      mesh.material = mat;
      mesh.isPickable = false;
      return mesh;
    }
    if (crate) {
      box(1, .58, .76, .3, shell);
      box(1.04, .06, .8, .46, trim);
      for (const side of [-1, 1]) box(.08, .62, .8, .32, trim).position.x = side * .32;
      box(.32, .04, .16, .6, trim);
    } else {
      box(.55, .18, .44, .12, shell);
      box(.58, .05, .47, .2, color);
      if (item.definition === "grenadeLauncher" || item.definition === "flamethrower") {
        const launcher = item.definition === "flamethrower" ? createFlamethrower(node) : createLauncher(node);
        launcher.position.set(-.13, .5, 0);
        launcher.rotation.set(-.28, 1.2, 0);
        launcher.scaling.setAll(.82);
      } else if (item.definition === "pistol") {
        const pistol = createPistol(node);
        pistol.position.set(-.12, .53, 0);
        pistol.scaling.scaleInPlace(1.8);
        pistol.rotation.x = -.6;
      } else {
        const gem = box(.24, .24, .24, .55, color);
        gem.rotation.set(.78, 0, .78);
      }
    }
    const beam = box(.045, 1.25, .045, 1.35, color);
    return { node, beam, crate };
  }
  const nodes = new Map<GroundItem, ReturnType<typeof build>>();
  return (active: ReadonlySet<GroundItem>, player: Point, target: GroundItem | undefined, highlight: boolean) => {
    for (const [entry, view] of nodes) {
      if (active.has(entry) && view.crate === entry.crate) continue;
      view.node.dispose();
      nodes.delete(entry);
    }
    for (const entry of active) {
      let view = nodes.get(entry);
      if (!view) nodes.set(entry, view = build(entry));
      view.beam.isVisible = entry === target || (highlight && distance(player, entry.position) <= gearRules.highlightRange);
      view.node.scaling.setAll(entry === target ? 1.18 : 1);
    }
  };
}
