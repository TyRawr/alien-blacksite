import "@babylonjs/core/Meshes/instancedMesh";
import "@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/instancesVertex";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Constants } from "@babylonjs/core/Engines/constants";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { flameConfig, type FlameJet, type createFlames } from "../game-core/flames";

// In the orthographic camera, each puff's projected X and Y axes define
// the viewing ray in unit-sphere space, including nonuniform instance scale.
const vertexSource = `
attribute vec3 position;
uniform mat4 viewProjection;
#include<instancesDeclaration>
varying vec3 local;
varying vec3 ray;
void main() {
  #include<instancesVertex>
  mat4 clip = viewProjection * finalWorld;
  vec3 projX = vec3(clip[0].x, clip[1].x, clip[2].x);
  vec3 projY = vec3(clip[0].y, clip[1].y, clip[2].y);
  ray = normalize(cross(projX, projY));
  local = position;
  gl_Position = clip * vec4(position, 1.0);
}`;

// Squared half-chord length gives a bright interior and a feathered rim.
// Additive blending keeps overlapping tongues independent of draw order.
const fragmentSource = `
precision highp float;
uniform vec3 heat;
varying vec3 local;
varying vec3 ray;
void main() {
  vec3 radial = local - ray * dot(local, ray);
  float density = max(0.0, 1.0 - dot(radial, radial));
  gl_FragColor = vec4(heat, density * density * 0.68);
}`;

// Sample visual variation per flame lifetime, independent of gameplay randomness.
function flicker(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

export function createFlameView(scene: Scene) {
  function layer(color: string) {
    const source = CreateIcoSphere("fire-source", { subdivisions: 2, radius: 1 }, scene);
    source.isVisible = source.isPickable = false;
    const mat = new ShaderMaterial("fire-" + color, scene, { vertexSource, fragmentSource }, {
      attributes: ["position"], uniforms: ["world", "viewProjection", "heat"], needAlphaBlending: true,
    });
    mat.setColor3("heat", Color3.FromHexString(color));
    mat.alphaMode = Constants.ALPHA_ADD;
    mat.disableDepthWrite = true;
    source.material = mat;
    const instanced = scene.getEngine().getCaps().instancedArrays;
    const pool: AbstractMesh[] = [];
    let count = 0;
    function draw(x: number, y: number, z: number, width: number, height: number, length: number) {
      let part = pool[count++];
      if (!part) {
        part = instanced ? source.createInstance("fire-wisp") : source.clone("fire-wisp");
        part.isVisible = true;
        pool.push(part);
        part.isPickable = false;
      }
      part.setEnabled(true);
      part.position.set(x, y, z);
      part.scaling.set(width, height, length);
      return part;
    }
    function finish() {
      for (let i = count; i < pool.length; i++) pool[i].setEnabled(false);
      count = 0;
    }
    return { draw, finish };
  }
  const layers = ["#F52605", "#FF6108", "#FFAF24", "#FFF1AC"].map(layer);
  // Each section follows the emitter with a longer time constant farther out.
  // Keep heading unwrapped so crossing the ±π seam never reverses the plume.
  const trail = Array.from({ length: 13 }, () => ({ x: 0, y: 0, z: 0, yaw: 0 }));
  let tracking = false;
  let clock = 0;
  return function update(flames: ReturnType<typeof createFlames>, dt: number, alpha: number, muzzle?: FlameJet["origin"]) {
    clock += dt;
    const { jet, burning } = flames;
    if (!jet) tracking = false;
    if (jet) {
      const center = jet.ends[Math.floor(jet.ends.length / 2)];
      const heading = Math.atan2(center.x - jet.origin.x, center.z - jet.origin.z);
      const emitter = jet.ends.length === 1 ? jet.origin : muzzle ?? jet.origin;
      if (!tracking || !jet.release) {
        const turn = heading - trail[0].yaw;
        const yaw = trail[0].yaw + Math.atan2(Math.sin(turn), Math.cos(turn));
        for (let i = 0; i < trail.length; i++) {
          const section = trail[i];
          const lag = .095 * i / (trail.length - 1);
          const follow = !tracking || !lag ? 1 : 1 - Math.exp(-dt / lag);
          section.yaw += (yaw - section.yaw) * follow;
          section.x += (emitter.x - section.x) * follow;
          section.y += (emitter.y - section.y) * follow;
          section.z += (emitter.z - section.z) * follow;
        }
        tracking = true;
      }
      const ramp = jet.pressure * (2 - jet.pressure);
      const reach = .16 + .84 * ramp;
      const fade = (.45 + .55 * ramp) * (1 - jet.release);
      jet.ends.forEach((end, i) => {
        const { x, y, z } = jet.origin;
        const dx = end.x - x, dy = end.y - y, dz = end.z - z;
        const length = Math.hypot(dx, dy, dz);
        if (length < .01) return;
        const offset = Math.atan2(dx, dz) - heading;
        const horizontal = Math.hypot(dx, dz);
        const pitch = -Math.atan2(dy, horizontal);
        const edge = Math.abs(i - (jet.ends.length - 1) / 2) / (flameConfig.rays / 2);
        const depth = Math.sqrt(1 - edge * edge);
        const steps = Math.ceil(length * reach * 3.2);
        // Advect independent plumes through the cross-section of the cone.
        // Travel is in world units so hitting a wall shortens the stream.
        for (let j = 0; j < steps; j++) {
          const seed = i * 17.17 + j * 3.88;
          const phase = (j + .2 * Math.sin(seed)) / steps + i * .381;
          const t = ((phase + clock * (11 + Math.sin(i * 2)) / length) % 1) * reach;
          // Stop emitting at the nozzle on release. The last puffs drift out and rise.
          if (t < jet.release * reach * .75) continue;
          const distance = length * t;
          const curl = seed + distance * 2.4;
          const width = distance * .125;
          const side = width * (.43 * Math.sin(curl) + .19 * Math.sin(seed));
          const lift = width * (depth * Math.cos(curl) + .81 * t);
          const size = (.075 + width * (.59 + .13 * Math.cos(seed))) * fade;
          const r = size * Math.min(1, (1 - t) * 7) * (1 - .32 * edge);
          const heat = Math.max(0, Math.min(3, Math.floor(4.4 - 3.9*t - edge*2 + .48*Math.sin(curl))));
          const index = t * (trail.length - 1);
          const k = Math.floor(index), blend = index - k;
          const a = trail[k], b = trail[k + 1];
          const yaw = a.yaw + (b.yaw - a.yaw) * blend + offset;
          const sin = Math.sin(yaw), cos = Math.cos(yaw);
          const px = a.x + (b.x - a.x)*blend + horizontal*t*sin + cos*side;
          const pz = a.z + (b.z - a.z)*blend + horizontal*t*cos - sin*side;
          const py = Math.max(.035, a.y + (b.y - a.y)*blend + dy*t + lift + jet.release * .45);
          const part = layers[heat].draw(px, py, pz, r, r * 1.28,
            Math.min(.23 + r, length - distance, distance + .07) * fade);
          part.rotation.set(pitch - .45*t, yaw + .14*Math.sin(curl), curl);
          if (j % 5 === 0 && t > .25) {
            const spark = layers[3].draw(px, py + width*t, pz, .032*fade, .032*fade, .14*fade);
            spark.rotation.set(pitch - .7*t, yaw, 0);
          }
        }
      });
    }
    for (const [enemy, burn] of burning) {
      if (!enemy.health) continue;
      const { position, previous, definition, id } = enemy;
      const x = previous.x + (position.x - previous.x) * alpha;
      const z = previous.z + (position.z - previous.z) * alpha;
      for (let i = 0; i < 5 + burn.stacks * 2; i++) {
        const seed = id * 31 + i + 1;
        const age = clock * (1.8 + 1.5 * flicker(seed)) + flicker(seed + 103);
        const t = age % 1;
        // Keep each root fixed on the moving body until its flame dies away.
        const life = seed * 997 + Math.floor(age) * 11;
        const angle = flicker(life) * 2 * Math.PI;
        const radius = definition.radius * (.58 + .44 * flicker(life + 1));
        const rise = .52 + .48 * flicker(life + 2);
        const sway = Math.sin(7*t + angle) * .06 * t;
        const swell = Math.sin(Math.PI * Math.sqrt(t));
        const size = (.11 + .025 * burn.stacks) * (.75 + .55 * flicker(life + 3)) * swell;
        const y = (position.y ?? 0) + definition.height * (.2 + .34 * flicker(life + 4) + rise*t);
        const part = layers[t < .28 ? 2 : t < .68 ? 1 : 0].draw(
          x + radius*Math.sin(angle) + sway, y, z + radius*Math.cos(angle), size, size * (1.7 + rise), size);
        part.rotation.set(.2 * Math.sin(angle), angle, .24 * Math.cos(angle) + sway);
      }
    }
    for (const layer of layers) layer.finish();
  };
}
