import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { CreateBoxVertexData } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinderVertexData } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Block } from "../game-core/room";

const ink = "#192939", steel = "#537889", porcelain = "#DAF1F2";
const teal = "#148B98", mint = "#54FFE4", violet = "#DB83FF", gold = "#FFBB52";

// Sample more densely around the stamped border and the two lower grooves.
// Each depth step recesses the face by 2% of the panel thickness.
const panelU = [0, .045, .07, .09, .12, .88, .91, .93, .955, 1];
const panelV = [0, .27, .3, .34, .38, .42, .46, .5, .54, .88, .92, .96, 1];
const panelDepth = [
  "0000000000",
  "0000000000",
  "0022222200",
  "0021111200",
  "0021331200",
  "0021111200",
  "0021331200",
  "0021111200",
  "0021001200",
  "0021001200",
  "0022222200",
  "0000000000",
  "0000000000",
];

function wallPanel(width: number, height: number, depth: number) {
  const panel = CreateBoxVertexData({ width, height, depth });
  const positions = Array.from(panel.positions!);
  const uvs = Array.from(panel.uvs!);
  // Keep the four narrow edges and replace the two broad faces with displaced grids.
  const indices = Array.from(panel.indices!).filter(i => panel.normals![3 * i + 2] === 0);
  const stride = panelU.length;
  for (const side of [-1, 1]) {
    panelV.forEach((v, row) => {
      panelU.forEach((u, col) => {
        const i = positions.length / 3;
        const inset = Number(panelDepth[row][col]) * .02;
        positions.push(side * (u - .5) * width, (v - .5) * height, side * (.5 - inset) * depth);
        uvs.push(u, v);
        if (row && col) {
          const a = i - stride - 1;
          indices.push(a, i - 1, i, a, i, a + 1);
        }
      });
    });
  }
  panel.positions = positions;
  panel.indices = indices;
  panel.uvs = uvs;
  panel.normals = [];
  VertexData.ComputeNormals(positions, indices, panel.normals);
  return panel;
}

export const panelCount = (length: number) => Math.max(1, Math.round(length / 2.6));

// Build along the long axis, with the front facing the camera on either orientation.
// Batch colored parts into a single mesh per solid and one per tabletop.
export function furnish(mesh: Mesh, block: Block & { vaultable?: boolean }, wall: boolean, office: boolean) {
  const { width, depth, height: h } = block;
  const length = Math.max(width, depth), span = Math.min(width, depth);
  const parts: VertexData[] = [];
  function part(data: VertexData, color: string, x: number, y: number, z: number) {
    const tint = Color3.FromHexString(color);
    const colors: number[] = [];
    for (let i = 0; i < data.positions!.length; i += 3) colors.push(tint.r, tint.g, tint.b, 1);
    data.colors = colors;
    data.transform(Matrix.Translation(x, y - h / 2, z));
    parts.push(data);
  }
  function box(color: string, x: number, y: number, z: number, width: number, height: number, depth: number) {
    part(CreateBoxVertexData({ width, height, depth }), color, x, y, z);
  }
  function cylinder(color: string, x: number, bottom: number, z: number, diameter: number, height: number) {
    part(CreateCylinderVertexData({ diameter, height, tessellation: 10 }), color, x, h + bottom + height / 2, z);
  }
  function finish(target: Mesh) {
    const [first, ...rest] = parts;
    first.merge(rest);
    if (depth > width) first.transform(Matrix.RotationY(-Math.PI / 2));
    first.applyToMesh(target);
    parts.length = 0;
  }

  if (wall) {
    // Recess the core below the cap and the cap behind its light strip to avoid z-fighting.
    const coreHeight = h * .98;
    box(ink, 0, coreHeight / 2, 0, length, coreHeight, span * .76);
    const bays = panelCount(length);
    const pitch = length / bays;
    for (let i = 0; i < bays; i++) {
      const x = (i + .5) * pitch - length / 2;
      part(wallPanel(pitch * .96, h * .72, span * .92), "#819EAF", x, h * .56, 0);
      box(steel, x, h * .1, 0, pitch * .96, h * .16, span);
      box(teal, x, h * .33, 0, pitch * .96, h * .085, span);
      box(steel, x, h * .97, 0, pitch * .94, h * .06, span * .96);
      box(mint, x, h * .96, 0, pitch * .54, h * .035, span);
      if (i % 3 === 1) {
        for (let j = 0; j < 4; j++) box(ink, x, h * (.67 + j * .05), 0, pitch * .58, .055, span);
      }
    }
    finish(mesh);
    return;
  }

  box(ink, 0, h * .45, 0, length - .12, h * .9, span * .8);
  box(porcelain, 0, h * .95, 0, length, h * .1, span);
  box(teal, 0, h * .86, 0, length - .04, h * .08, span * .96);
  const count = Math.round(length / 1.12);
  const bay = (length - .16) / count;
  for (let i = 0; i < count; i++) {
    const x = (i + .5 - count / 2) * bay;
    const rows = i % 2 ? 3 : 1;
    for (let j = 0; j < rows; j++) {
      const step = h * .68 / rows;
      const y = h * .11 + (j + .5) * step;
      box(rows === 1 ? steel : "#A2BBC5", x, y, 0, bay - .045, step - .035, span * .91);
      box(ink, x, y + step * .27, 0, bay * .42, .06, span * .97);
    }
  }
  finish(mesh);
  if (block.vaultable) return;

  if (office) {
    // Terminal, keyboard, file folder and pencil cup.
    box(ink, -.28, h + .04, .28, .68, .08, .4);
    box(steel, -.28, h + .22, .28, .14, .36, .12);
    box(ink, -.28, h + .58, .28, 1.18, .72, .12);
    box(teal, -.28, h + .58, .21, 1.06, .6, .03);
    for (let i = 0; i < 3; i++) box(mint, -.48 + i * .06, h + .73 - i * .12, .19, .46 + i * .12, .045, .02);
    box(ink, -.28, h + .04, -.3, .92, .08, .32);
    for (let i = 0; i < 3; i++) box(steel, -.28, h + .09, -.4 + i * .1, .82, .02, .055);
    box(gold, .78, h + .04, -.22, .64, .08, .76);
    box(porcelain, .8, h + .1, -.24, .54, .05, .65);
    cylinder(steel, .78, 0, .39, .29, .32);
    for (const i of [-1, 0, 1]) cylinder([mint, gold, violet][i + 1], .78 + i * .07, .32, .39, .055, .26 + i * .06);
  } else {
    // Beaker with a rolled lip and graduations.
    cylinder(mint, -.78, 0, -.1, .56, .43);
    cylinder("#93CFDF", -.78, .43, -.1, .56, .23);
    cylinder(porcelain, -.78, .66, -.1, .62, .06);
    cylinder(teal, -.78, .72, -.1, .49, .01);
    for (let i = 0; i < 3; i++) box(ink, -.78, h + .16 + i * .12, -.38, .13, .035, .02);
    box(ink, .57, h + .05, .15, 1.34, .1, .52);
    for (const x of [0, 1.14]) box(steel, x, h + .25, .15, .08, .4, .4);
    box(steel, .57, h + .42, .15, 1.34, .08, .5);
    [violet, mint, gold, violet].forEach((color, i) => {
      const x = .18 + i * .26;
      cylinder(color, x, .1, .15, .17, .5);
      cylinder(porcelain, x, .6, .15, .17, .14);
      cylinder(color, x, .74, .15, .21, .07);
    });
  }
  const props = new Mesh(office ? "desk-supplies" : "lab-glassware", mesh.getScene());
  props.position.copyFrom(mesh.position);
  const scale = .65;
  props.scaling.setAll(scale);
  // Vertices are relative to the cabinet center. Keep the counter plane fixed.
  props.position.y += (1 - scale) * h / 2;
  props.material = mesh.material;
  props.isPickable = false;
  finish(props);
}
