import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateSphereVertexData } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateCylinderVertexData } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import type { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";

// Periodic muscle fibres, branching dark seams and fine shell pitting.
export function crawlerSkin(scene: Scene) {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < pixels.length / 4; i++) {
    const u = (i % 128) * Math.PI / 64;
    const v = Math.floor(i / 128) * Math.PI / 64;
    const fold = u * 6 + Math.sin(v * 3 + Math.sin(u * 4)) + 0.4 * Math.sin(v * 8);
    const vein = Math.pow(Math.max(0, Math.cos(fold)), 12);
    const grain = Math.sin(723 * i + i * i);
    const shade = 215 + 19 * grain + 18 * Math.sin(fold * 4) - 85 * vein;
    pixels.set([shade, shade - 50 * vein, shade - 35 * vein, 255], i * 4);
  }
  return RawTexture.CreateRGBATexture(pixels, 128, 128, scene);
}

export type XYZ = [number, number, number];
const blood: XYZ = [0.87, 0.055, 0.09];
const shell: XYZ = [0.32, 0.028, 0.056];
const black: XYZ = [0.055, 0.012, 0.03];
const ivory: XYZ = [1, 0.75, 0.49];

function add(group: VertexData[], data: VertexData, color: XYZ, center: Vector3,
  rotation = Quaternion.Identity()) {
  data.transform(Matrix.Compose(Vector3.One(), rotation, center));
  data.colors = Array.from({ length: data.positions!.length / 3 }, () => [...color, 1]).flat();
  group.push(data);
}
export function oval(group: VertexData[], color: XYZ, center: XYZ, size: XYZ) {
  const [diameterX, diameterY, diameterZ] = size;
  add(group, CreateSphereVertexData({ segments: 5, diameterX, diameterY, diameterZ }),
    color, new Vector3(...center));
}
export function spike(group: VertexData[], color: XYZ, from: XYZ, to: XYZ, width: number, tip = 0) {
  const start = new Vector3(...from), end = new Vector3(...to);
  const axis = end.subtract(start);
  const height = axis.length();
  const rotation = Quaternion.FromUnitVectorsToRef(Vector3.Up(), axis.normalize(), new Quaternion());
  add(group, CreateCylinderVertexData({ height, tessellation: 7, diameterBottom: width,
    diameterTop: tip }), color, Vector3.Center(start, end), rotation);
}

// Bake each moving group once. Local +Z faces the prey.
export function crawlerGeometry() {
  const body: VertexData[] = [], jaw: VertexData[] = [], eyes: VertexData[] = [];
  const claws: VertexData[][] = [[], []];
  const legs: VertexData[][] = [[], []];
  // A narrow rib cage with overlapping plates tapering into a barbed tail.
  spike(body, blood, [0, .54, -.48], [0, .74, .19], .24, .54);
  oval(body, blood, [0, .63, .02], [.51, .64, .64]);
  spike(body, shell, [0, .54, -.43], [0, .34, -.89], .23, .07);
  spike(body, ivory, [0, .34, -.88], [0, .48, -1.08], .086);
  for (let i = 0; i < 4; i++) {
    const y = .88 - i * .095, z = .08 - i * .18;
    oval(body, shell, [0, y, z], [.6 - .098 * i, .28 - .036 * i, .39]);
    spike(body, ivory, [0, y + .07, z], [0, y + .32 - .04 * i, z - .26], .103);
  }
  oval(body, black, [0, .69, .36], [.4, .36, .42]);
  spike(body, shell, [0, .86, .22], [0, .76, .61], .44, .19);
  // Lower mandible hinges at its rear edge.
  oval(jaw, blood, [0, 0, .105], [.34, .11, .34]);
  for (const s of [-1, 1]) {
    spike(body, blood, [s * .13, .43, 0], [s * .18, 0, -.12], .095);
    // Forked cheek fins frame the mouth. The longer hook pivots at the shoulder.
    spike(body, blood, [s * .14, .84, .32], [s * .33, 1.04, -.14], .14);
    const claw = claws[Number(s > 0)];
    const elbow: XYZ = [s * .22, .21, .29];
    const wrist: XYZ = [s * .24, .16, .68];
    spike(claw, blood, [0, 0, 0], elbow, .17, .11);
    spike(claw, shell, elbow, wrist, .18, .095);
    spike(claw, ivory, wrist, [s * .17, .04, .87], .112, .071);
    spike(claw, ivory, [s * .17, .04, .87], [s * .07, -.17, .96], .074);
    spike(claw, ivory, [s * .23, .15, .58], [s * .14, -.03, .71], .065);
    spike(eyes, ivory, [s * .19, .963, .14], [s * .13, .91, -.17], .054, .025);
    for (let i = 0; i < 3; i++) {
      const x = s * (.035 + i * .05);
      oval(eyes, ivory, [x, .845 + i * .032, .545 - i * .085], [.061, .075, .056]);
      spike(body, ivory, [x, .738, .57 - i * .023], [x * .85, .65 - i * .03, .59], .06);
      spike(jaw, ivory, [x, .03, .21 - i * .015], [x, .135 + i * .023, .24], .051);
      const group = legs[(i + Number(s > 0)) % 2];
      const z = (i - 1) * .24;
      const knee: XYZ = [s * .38, .68 + i * .08, z];
      const ankle: XYZ = [s * .43, .16, z * 1.45];
      spike(group, blood, [s * .19, .46, z * .6], knee, .16, .105);
      oval(group, shell, knee, [.15, .17, .15]);
      spike(group, shell, knee, ankle, .133, .055);
      spike(group, ivory, ankle, [s * .36, 0, z * 1.45 + .05], .069);
    }
  }
  return [body, jaw, eyes, ...legs, ...claws].map(([first, ...parts]) => first.merge(parts));
}
