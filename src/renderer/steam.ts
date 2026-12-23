import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import type { Scene } from "@babylonjs/core/scene";
import type { Point } from "../game-core/room";

// A feathered, uneven silhouette keeps overlapping, rotating wisps soft.
function vapor(scene: Scene) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = (i % size + .5) / size * 2 - 1;
    const y = (Math.floor(i / size) + .5) / size * 2 - 1;
    const r = Math.hypot(x + .12 * Math.sin(y * 7), y + .09 * Math.cos(x * 9));
    const alpha = Math.max(0, 1 - (r / .86) ** 2) ** 2;
    pixels.set([255, 255, 255, 255 * alpha], i * 4);
  }
  return RawTexture.CreateRGBATexture(pixels, size, size, scene, true, false);
}

export function addSteam(ground: Mesh, vent: Point) {
  const scene = ground.getScene();
  const phase = scene.particleSystems.length * 1.7;
  const steam = new ParticleSystem("vent-steam", 48, scene);
  // The floor owns visibility, including undiscovered loot rooms.
  steam.emitter = ground;
  const x = vent.x - ground.position.x, z = vent.z - ground.position.z;
  steam.createBoxEmitter(
    new Vector3(-.18, .85, -.22), new Vector3(.32, 1.2, .22),
    new Vector3(x - .31, .04, z - .18), new Vector3(x + .31, .07, z + .18),
  );
  steam.particleTexture = vapor(scene);
  steam.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  steam.updateSpeed = 1 / 60;
  steam.minLifeTime = .95;
  steam.maxLifeTime = 1.55;
  steam.minAngularSpeed = -1.3;
  steam.maxAngularSpeed = 1.3;
  steam.maxInitialRotation = Math.PI * 2;
  steam.gravity = new Vector3(.19, -.22, .08);
  steam.addSizeGradient(0, .22, .38);
  steam.addSizeGradient(.45, .72, .96);
  steam.addSizeGradient(1, 1.25, 1.65);
  steam.addColorGradient(0, new Color4(.8, .94, 1, 0));
  steam.addColorGradient(.14, new Color4(.8, .94, 1, .47));
  steam.addColorGradient(.55, new Color4(.7, .85, .94, .2));
  steam.addColorGradient(1, new Color4(.64, .8, .9, 0));
  let time = phase;
  scene.onBeforeRenderObservable.add(() => {
    time += scene.getEngine().getDeltaTime() / 1000;
    steam.emitRate = 5 + 24 * Math.max(0, Math.cos(time * 1.8)) ** 2;
  });
  steam.start();
}
