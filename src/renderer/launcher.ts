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

export const launcherMuzzle = .522;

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
  function sleeve(name: string, color: string, z: number, diameter: number, length: number, y = 0) {
    const part = tube(scene, name, diameter, length, color);
    part.parent = root;
    part.position.set(0, y, z);
    return part;
  }

  // Slim stock, pistol grip and a raised sight rail above the cylinder.
  block(dark, -.033, -.266, .088, .16, .042).rotation.x = -.12;
  block(steel, .005, -.155, .064, .053, .196);
  block(dark, 0, .012, .117, .128, .19);
  block(dark, -.124, .013, .078, .17, .082).rotation.x = .22;
  block(white, .064, .151, .084, .039, .415);
  block(dark, .09, .195, .062, .018, .265);
  block(amber, .105, .312, .032, .022, .023);

  // The upper chamber lines up with the bore. Leave the flutes exposed.
  const axis = -.079;
  sleeve("launcher-drum", dark, .213, .193, .205, axis);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const y = axis + .079 * Math.cos(angle);
    const x = .079 * Math.sin(angle);
    sleeve("launcher-chamber", steel, .213, .091, .2, y).position.x = x;
    sleeve("launcher-recess", dark, .328, .059, .005, y).position.x = x;
  }
  sleeve("launcher-backplate", dark, .103, .254, .026, axis);
  sleeve("launcher-band", amber, .121, .252, .014, axis);
  sleeve("launcher-face", white, .317, .254, .021, axis);
  sleeve("launcher-hub", steel, .334, .05, .016, axis);

  // A short, narrow snout leaves the drum as the widest silhouette.
  block(dark, -.084, .371, .071, .189, .059).rotation.x = -.12;
  sleeve("launcher-barrel", dark, .411, .124, .168);
  sleeve("launcher-collar", steel, .365, .148, .064);
  sleeve("launcher-ring", amber, .474, .134, .018);
  sleeve("launcher-lip", steel, .505, .144, .03);
  sleeve("launcher-bore", dark, launcherMuzzle - .002, .105, .004);
  return root;
}
