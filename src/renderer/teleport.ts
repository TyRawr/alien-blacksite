import { Constants } from "@babylonjs/core/Engines/constants";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { CreateCylinderVertexData } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import { materializeSeconds, type Enemy } from "../game-core/enemies";

// World-space value noise keeps the mask continuous across articulated parts.
const noise = `
float warpHash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float warpNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec3 x = vec3(1,0,0), y = vec3(0,1,0), z = vec3(0,0,1);
  return mix(
    mix(mix(warpHash(i), warpHash(i+x), f.x), mix(warpHash(i+y), warpHash(i+x+y), f.x), f.y),
    mix(mix(warpHash(i+z), warpHash(i+x+z), f.x), mix(warpHash(i+y+z), warpHash(i+x+y+z), f.x), f.y),
    f.z);
}`;

// Babylon binds visibility per mesh, so arrivals can share their normal lit skins.
class ArrivalMask extends MaterialPluginBase {
  constructor(material: StandardMaterial) {
    super(material, "ArrivalMask", 200, {}, true, true);
  }

  getCustomCode(stage: string) {
    if (stage !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: noise,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
        if (visibility < 1.0) {
          vec3 p = vPositionW * 5.5;
          float field = warpNoise(p);
          float front = visibility * 1.32 - .12 - field;
          if (front < 0.0) discard;
          float edge = 1.0 - smoothstep(.015, .15, front);
          vec3 trim = mix(vec3(.0,.72,1.), vec3(.58,1.,.82), edge);
          color.rgb = mix(color.rgb, trim, edge) + edge * vec3(.08,.35,.25);
          color.a = max(color.a, edge * .96) * smoothstep(0., .025, front);
        }`,
    };
  }
}

const vertexSource = `
attribute vec3 position;
attribute vec2 uv;
uniform mat4 worldViewProjection;
varying vec3 local;
varying float around;
void main() {
  local = position;
  around = uv.x;
  gl_Position = worldViewProjection * vec4(position, 1.);
}`;

const fragmentSource = `
precision highp float;
varying vec3 local;
varying float around;
uniform float age;
void main() {
  float h = local.y + .5;
  float fade = smoothstep(0., .09, age) * (1. - smoothstep(.56, 1.3, age));
  vec3 aqua = vec3(.04, .92, .69);
  vec3 blue = vec3(.04, .54, 1.);
  if (h < .0001) {
    float r = length(local.xz);
    float ring = 1. - smoothstep(.005, .043, abs(r - .88));
    gl_FragColor = vec4(aqua, fade * (.48 * ring + .12 * (1. - r)));
  } else {
    float strand = pow(.5 + .5 * cos(around * 16. * 6.283185), 8.);
    float light = .055 + .13 * exp(-h * 12.) + .085 * strand;
    vec3 tint = mix(aqua, blue, smoothstep(0., .76, h));
    gl_FragColor = vec4(tint, fade * light * (1. - smoothstep(.54, 1., h)));
  }
}`;

export function createTeleports(scene: Scene, skins: StandardMaterial[]) {
  for (const skin of skins) new ArrivalMask(skin);
  const geometry = CreateCylinderVertexData({ height: 1, diameter: 2, tessellation: 40, cap: Mesh.CAP_START });
  const beam = new ShaderMaterial("teleport-light", scene, { vertexSource, fragmentSource }, {
    attributes: ["position", "uv"], uniforms: ["worldViewProjection", "age"], needAlphaBlending: true,
  }, false); // Share one effect so onBind can update the age for each column.
  beam.alphaMode = Constants.ALPHA_ADD;
  beam.backFaceCulling = false;
  beam.disableDepthWrite = true;
  beam.onBindObservable.add(mesh => beam.getEffect().setFloat("age", mesh!.metadata.age));

  return (enemy: Enemy, parts: Mesh[], shadow: Mesh) => {
    const column = new Mesh("spawn-beam", scene);
    geometry.applyToMesh(column);
    column.material = beam;
    column.isPickable = false;
    const timing = { age: 0 };
    column.metadata = timing;
    const radius = enemy.definition.radius * 1.95;
    column.position.set(enemy.previous.x, (enemy.position.y ?? 0) + 2.02, enemy.previous.z);
    column.rotation.y = enemy.id * 2.4;
    return {
      dispose: () => column.dispose(),
      update(seconds: number) {
        timing.age += seconds;
        const { age } = timing;
        const visible = enemy.health < enemy.definition.maxHealth ||
          enemy.state === "AttackWindup" || enemy.state === "AttackRecovery";
        const progress = visible ? 1 : Math.min(1, age / materializeSeconds);
        for (const part of parts) part.visibility = progress;
        shadow.visibility = progress;
        if (age >= 1.3) {
          column.dispose();
          return true;
        }
        const width = radius * Math.min(1, .28 + age * 5) * Math.min(1, (1.3 - age) / .46);
        column.scaling.set(width, 4, width);
        return false;
      },
    };
  };
}
