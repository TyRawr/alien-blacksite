import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";

function paint(scene: Scene, hex: string) {
  const name = "launcher-" + hex;
  const existing = scene.getMaterialByName(name);
  if (existing) return existing;
  const mat = new StandardMaterial(name, scene);
  mat.diffuseColor = Color3.FromHexString(hex);
  mat.emissiveColor = mat.diffuseColor.scale(hex === amber ? 1 : .22);
  return mat;
}

const dark = "#152336", steel = "#7795A7", white = "#D0E2E7", amber = "#FFAA28";

function tube(scene: Scene, name: string, diameter: number, length: number, color: string) {
  const mesh = CreateCylinder(name, { diameter, height: length, tessellation: 12 }, scene);
  mesh.bakeTransformIntoVertices(Matrix.RotationX(Math.PI / 2));
  mesh.material = paint(scene, color);
  mesh.isPickable = false;
  return mesh;
}

export const grenadeLength = .5;

export function createGrenade(scene: Scene) {
  const shell = tube(scene, "grenade", .24, grenadeLength, steel);
  for (const z of [-.16, .16]) {
    const band = tube(scene, "grenade-band", .26, .065, amber);
    band.parent = shell;
    band.position.z = z;
  }
  return shell;
}

// Both the equipped model and the dropped pickup face local +Z.
export function createLauncher(parent: TransformNode) {
  const scene = parent.getScene();
  const root = new TransformNode("grenade-launcher", scene);
  root.parent = parent;
  function block(color: string, y: number, z: number, width: number, height: number, depth: number) {
    const part = CreateBox("launcher-frame", { width, height, depth }, scene);
    part.material = paint(scene, color);
    part.parent = root;
    part.position.set(0, y, z);
    part.isPickable = false;
    return part;
  }
  function sleeve(color: string, z: number, diameter: number, length: number) {
    const part = tube(scene, "launcher-tube", diameter, length, color);
    part.parent = root;
    part.position.z = z;
  }
  block(dark, 0, -.13, .13, .15, .33);
  block(steel, -.1, .02, .095, .22, .1).rotation.x = -.2;
  block(dark, -.08, .17, .18, .12, .25);
  sleeve(white, .12, .235, .32);
  sleeve(dark, .418, .27, .39);
  for (const z of [.28, .35, .42]) sleeve(steel, z, .29, .027);
  sleeve(white, .56, .32, .16);
  sleeve(amber, .645, .335, .052);
  sleeve(dark, .704, .33, .07);
  sleeve(steel, .74, .265, .01);
  sleeve(dark, .746, .216, .01);
  sleeve(amber, .752, .12, .01);
  block(amber, .169, .585, .045, .03, .056);
  return root;
}
