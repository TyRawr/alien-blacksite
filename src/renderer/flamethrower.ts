import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";

export const flameMuzzle = .71;

// Local +Z follows the same hand mounts and aim axis as the rifle.
export function createFlamethrower(parent: TransformNode) {
  const scene = parent.getScene();
  const root = new TransformNode("flamethrower", scene);
  root.parent = parent;
  function paint(color: string, lit = false) {
    const name = "torch-" + color;
    const existing = scene.getMaterialByName(name);
    if (existing) return existing;
    const mat = new StandardMaterial(name, scene);
    mat.diffuseColor = Color3.FromHexString(color);
    mat.emissiveColor = mat.diffuseColor.scale(lit ? 1 : .18);
    mat.disableLighting = lit;
    return mat;
  }
  const steel = paint("#88A6B7"), ink = paint("#172638"), enamel = paint("#FF5823");
  const brass = paint("#FFB532"), pilot = paint("#84F6FF", true);
  function box(mat: typeof steel, y: number, z: number, width: number, height: number, depth: number) {
    const part = CreateBox("torch-frame", { width, height, depth }, scene);
    part.parent = root;
    part.material = mat;
    part.position.set(0, y, z);
    part.isPickable = false;
    return part;
  }
  function pipe(mat: typeof steel, x: number, y: number, z: number, diameter: number, length: number) {
    const part = CreateCylinder("torch-pipe", { diameter, height: length, tessellation: 10 }, scene);
    part.rotation.x = Math.PI / 2;
    part.position.set(x, y, z);
    part.material = mat;
    part.parent = root;
    part.isPickable = false;
  }
  box(ink, 0, -.13, .088, .108, .31);
  box(steel, .01, .104, .15, .153, .32);
  box(ink, -.125, .008, .085, .17, .09).rotation.x = .22;
  box(ink, -.082, .17, .18, .102, .15);
  // Paired safety-orange fuel bottles with dark retaining straps.
  for (const side of [-1, 1]) {
    const x = side * .103;
    pipe(enamel, x, .018, .095, .108, .293);
    for (const z of [.003, .191]) pipe(ink, x, .018, z, .115, .03);
    pipe(brass, x, .018, .26, .055, .04);
  }
  pipe(ink, 0, 0, .443, .092, .37);
  pipe(brass, 0, -.067, .461, .035, .435);
  for (const z of [.31, .37, .43, .49]) pipe(steel, 0, 0, z, .12, .029);
  pipe(enamel, 0, 0, .596, .134, .117);
  pipe(ink, 0, 0, .676, .153, .058);
  pipe(brass, 0, 0, .701, .157, .016);
  pipe(ink, 0, 0, .707, .12, .006);
  pipe(pilot, 0, -.078, .695, .037, .047);
  return root;
}
