import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import { oval, spike, type XYZ } from "./crawler";

// Irregular dark pores with pale rims over a mottled, slick membrane.
export function spitterSkin(scene: Scene) {
  const pixels = new Uint8ClampedArray(128 * 128 * 4);
  for (let i = 0; i < pixels.length / 4; i++) {
    const u = (i % 128) * Math.PI / 64;
    const v = Math.floor(i / 128) * Math.PI / 64;
    const cells = Math.sin(9 * u + Math.sin(4 * v)) * Math.cos(6 * v + Math.sin(5 * u));
    const rim = Math.exp(-180 * (cells - .68) ** 2);
    const shade = 194 + 26 * Math.sin(3 * u + 4 * v) + 34 * rim - 125 * Math.max(0, cells) ** 6;
    pixels.set([shade, shade + 22 * rim, shade + 20, 255], i * 4);
  }
  return RawTexture.CreateRGBATexture(new Uint8Array(pixels.buffer), 128, 128, scene);
}

export function spitterGeometry() {
  const body: VertexData[] = [], mouth: VertexData[] = [], eyes: VertexData[] = [];
  const legs: VertexData[][] = [[], []], sacs: VertexData[][] = [[], []];
  const hide: XYZ = [.13, .37, .38], shell: XYZ = [.08, .09, .2];
  const venom: XYZ = [.76, .22, .98], bone: XYZ = [.68, .98, .83];
  oval(body, hide, [0, .45, -.09], [.7, .59, 1.04]);
  oval(body, shell, [0, .59, .18], [.62, .36, .51]);
  for (let i = 0; i < 4; i++) {
    spike(body, bone, [0, .65, .09 - i * .15], [0, .96 + i * .08, -.02 - i * .19], .13);
  }
  // The flared lip points along local +Z at projectile height.
  spike(mouth, hide, [0, 0, 0], [0, 0, .44], .36, .15);
  spike(mouth, bone, [0, 0, .37], [0, 0, .52], .15, .28);
  oval(mouth, shell, [0, 0, .52], [.215, .215, .045]);
  for (const side of [-1, 1]) {
    const sac = sacs[Number(side > 0)];
    oval(sac, venom, [0, 0, 0], [.43, .56, .71]);
    oval(sac, hide, [0, -.14, 0], [.46, .35, .75]);
    for (let i = 0; i < 3; i++) {
      oval(sac, bone, [side * .13, .2, (i - 1) * .135], [.064, .068, .09]);
    }
    oval(eyes, bone, [side * .18, .7, .34], [.125, .115, .16]);
    spike(eyes, bone, [side * .11, .75, .21], [side * .11, .78, -.24], .064, .032);
    for (const end of [-1, 1]) {
      const leg = legs[Number(side === end)];
      const knee: XYZ = [side * .51, .44, end * .34];
      const foot: XYZ = [side * .43, .06, end * .48];
      spike(leg, shell, [side * .2, .38, end * .18], knee, .23, .15);
      spike(leg, hide, knee, foot, .17, .095);
      oval(leg, bone, foot, [.15, .12, .21]);
    }
  }
  return [body, mouth, eyes, ...legs, ...sacs].map(([first, ...parts]) => first.merge(parts));
}

export function poseSpitter(parts: Mesh[], height: number, time: number, charge: number, recovery: number) {
  const [, mouth, , , , left, right] = parts;
  const breath = Math.sin(time * 3);
  const kick = Math.max(0, 1 - recovery / .32) ** 2;
  const pressure = charge * charge - .65 * kick;
  mouth.position.set(0, height, .21 + .07 * charge - .12 * kick);
  mouth.rotation.x = -.12 * (1 - charge) + .045 * breath * (1 - charge) - .29 * kick;
  mouth.scaling.set(1 + .19 * charge, 1 + .19 * charge, 1 + .1 * charge - .17 * kick);
  for (const sac of [left, right]) {
    const side = sac === left ? -1 : 1;
    const fill = .035 * breath + .22 * pressure;
    sac.position.set(side * (.225 + .14 * fill), .77 + .28 * fill, -.19);
    sac.scaling.set(1 + fill, 1 + fill, 1 + .45 * fill);
    sac.rotation.z = -side * (.18 + .21 * charge);
  }
}
