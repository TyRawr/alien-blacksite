import { Color3 } from "@babylonjs/core/Maths/math.color";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";

// Paint and machining marks are independent of the expedition random stream.
function paint(scene: Scene, hazard: boolean) {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 73;
  const noise = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  for (let y = 0; y < size; y++) {
    const grain = noise() * 8;
    for (let x = 0; x < size; x++) {
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      const chip = edge < 4 && noise() < .18;
      const shade = grain + noise() * 23 + (edge < 2 ? 16 : 0);
      const base = chip ? [106, 123, 128] : !hazard ? [208, 208, 208]
        : (x + y / 2) % 42 < 21 ? [239, 156, 8] : [6, 12, 18];
      const i = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.min(255, base[c] + shade);
      pixels[i + 3] = 255;
    }
  }
  return RawTexture.CreateRGBATexture(pixels, size, size, scene, true);
}

export function robotArmor(scene: Scene) {
  const enamel = paint(scene, false);
  const stripes = paint(scene, true);
  function finish(name: string, hex: string, lit = false) {
    const mat = new StandardMaterial("robot-" + name, scene);
    mat.diffuseColor = Color3.FromHexString(hex);
    mat.specularColor.setAll(lit ? 0 : .24);
    mat.emissiveColor = mat.diffuseColor.scale(lit ? 1 : .13);
    mat.disableLighting = lit;
    if (!lit) mat.diffuseTexture = name === "caution" ? stripes : enamel;
    return mat;
  }
  const colors = {
    shell: finish("shell", "#426477"), steel: finish("steel", "#91A9AF"),
    ceramic: finish("ceramic", "#E0E9E4"), seal: finish("seal", "#142330"),
    glass: finish("glass", "#06131E"), yellow: finish("yellow", "#FFB327"),
    caution: finish("caution", "#FFFFFF"), cyan: finish("cyan", "#55EDFF", true),
    flame: finish("flame", "#FF630D", true), ember: finish("ember", "#FFAB38", true),
    white: finish("white", "#EAFFFF", true),
  };

  // Four clipped rings give each plate a recessed lower edge and a chamfered crown.
  function plate(parent: TransformNode, color: keyof typeof colors,
    x: number, y: number, z: number, width: number, height: number, depth: number, taper = 1) {
    const mesh = new Mesh("robot-" + color, scene);
    mesh.parent = parent;
    mesh.position.set(x, y, z);
    mesh.isPickable = false;
    mesh.material = colors[color];
    const bevel = Math.min(width, height, depth, .14) * .13;
    const data = new VertexData();
    const positions: number[] = [], indices: number[] = [], uvs: number[] = [];
    const ring = (level: number, inset: number, scale: number) => {
      const w = width * scale / 2 - inset, d = depth * scale / 2 - inset;
      const c = Math.min(w, d) * .36;
      return [[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]]
        .map(([a, b]) => [a, level, b]);
    };
    const h = height / 2;
    const rings = [ring(-h, bevel, taper), ring(-h + bevel, 0, taper),
      ring(h - bevel, 0, 1), ring(h, bevel, 1)];
    function face(points: number[][], cap = false) {
      const first = positions.length / 3;
      points.forEach(([a,b,c], i) => {
        positions.push(a,b,c);
        if (cap) uvs.push(a / width + .5, c / depth + .5);
        else uvs.push(i === 1 || i === 2 ? 1 : 0, i < 2 ? 0 : 1);
        if (i > 1) indices.push(first, first + i - 1, first + i);
      });
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        face([rings[k][i], rings[k][j], rings[k+1][j], rings[k+1][i]]);
      }
    }
    face(rings[0].reverse(), true);
    face(rings[3], true);
    data.positions = positions;
    data.indices = indices;
    data.uvs = uvs;
    data.normals = [];
    VertexData.ComputeNormals(positions, indices, data.normals);
    data.applyToMesh(mesh);
    return mesh;
  }
  return plate;
}
