import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import type { Scene } from "@babylonjs/core/scene";
import { halfArc } from "../game-core/melee";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";

// Paint the slash once in polar coordinates. Local +Z is the strike direction.
function slashTexture(scene: Scene) {
  const existing = scene.getTextureByName("slash-streaks");
  if (existing) return existing;
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  // Radius, half-width, start and end fractions along the swing.
  const trails = [
    [.962, .036, 0, 1], [.903, .012, .09, .84],
    [.84, .022, .03, .95], [.76, .01, .3, .9], [.685, .016, .12, .67],
  ];
  for (let y = size / 2; y < size; y++) {
    const z = (y + .5) * 2 / size - 1;
    for (let x = 0; x < size; x++) {
      const lateral = (x + .5) * 2 / size - 1;
      const sweep = .5 - Math.atan2(lateral, z) / (2 * halfArc);
      if (sweep <= 0 || sweep >= 1) continue;
      const radius = Math.hypot(lateral, z);
      let core = 0, glow = 0;
      for (const [r, width, start, end] of trails) {
        const t = (sweep - start) / (end - start);
        if (t <= 0 || t >= 1) continue;
        const taper = Math.sqrt(t) * Math.min(1, (1 - t) * 9);
        const distance = Math.abs(radius - r + .06 * (1 - t) ** 2);
        core = Math.max(core, Math.min(1, (width * taper - distance) * 128 + .5));
        glow = Math.max(glow, taper * (1 - distance / (width * 3)));
      }
      const i = (y * size + x) * 4;
      pixels[i] = 60 + 190 * core;
      pixels[i + 1] = 185 + 70 * core;
      pixels[i + 2] = 255;
      pixels[i + 3] = 255 * Math.min(1, core + .42 * glow);
    }
  }
  const texture = RawTexture.CreateRGBATexture(pixels, size, size, scene, true, false);
  texture.name = "slash-streaks";
  return texture;
}

export function slashMaterial(scene: Scene, name: string) {
  const key = name + "-slash";
  let material = scene.getMaterialByName(key);
  if (!material) {
    const streaks = new StandardMaterial(key, scene);
    streaks.disableLighting = true;
    streaks.emissiveTexture = streaks.opacityTexture = slashTexture(scene);
    streaks.transparencyMode = StandardMaterial.MATERIAL_ALPHABLEND;
    material = streaks;
  }
  return material;
}

export function createSlash(scene: Scene, name: string) {
  const arc = CreateGround(name, { width: 2, height: 2 }, scene);
  arc.material = slashMaterial(scene, name);
  arc.isPickable = false;
  arc.setEnabled(false);
  return arc;
}
