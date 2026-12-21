import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { Ray } from "@babylonjs/core/Culling/ray";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";

const lift = .012;

// Feather a black disc with vertex alpha so no texture or extra light is needed.
export function contactShadow(scene: Scene, name: string, radius: number) {
  const shadow = CreateGround(name, { width: 2, height: 2, subdivisions: 12 }, scene);
  const points = shadow.getVerticesData("position")!;
  const colors = [];
  for (let i = 0; i < points.length; i += 3) {
    const falloff = Math.max(0, 1 - points[i] ** 2 - points[i + 2] ** 2);
    colors.push(0, 0, 0, .68 * falloff ** 2);
  }
  shadow.setVerticesData("color", colors, false, 4);
  shadow.hasVertexAlpha = true;
  shadow.isPickable = false;
  shadow.position.y = lift;
  shadow.scaling.setAll(radius * 1.65);
  let material = scene.getMaterialByName("contact-shadow");
  if (!material) {
    const black = new StandardMaterial("contact-shadow", scene);
    black.disableLighting = true;
    black.transparencyMode = StandardMaterial.MATERIAL_ALPHABLEND;
    material = black;
  }
  shadow.material = material;
  return shadow;
}

export function playerShadow(actor: Mesh, radius: number, surfaces: readonly Mesh[]) {
  const shadow = contactShadow(actor.getScene(), "player-shadow", radius);
  actor.onDisposeObservable.add(() => shadow.dispose());
  const up = Vector3.Up();
  const ray = new Ray(Vector3.Zero(), Vector3.Down());
  const supports = surfaces.filter(m => /^(obstacle-|platform-|step-|ramp$)/.test(m.name));
  for (const mesh of supports) mesh.computeWorldMatrix(true);
  shadow.rotationQuaternion = Quaternion.Identity();

  return (feet: number) => {
    const { x, z } = actor.position;
    let height = 0;
    let normal = up;
    // Only the player leaves the floor. Use box tops directly and raycast slopes.
    if (feet > 0) {
      ray.origin.set(x, feet + .05, z);
      for (const mesh of supports) {
        const { minimumWorld: min, maximumWorld: max } = mesh.getBoundingInfo().boundingBox;
        if (x < min.x || x > max.x || z < min.z || z > max.z) continue;
        if (mesh.name === "ramp") {
          const hit = ray.intersectsMesh(mesh);
          if (hit.pickedPoint && hit.pickedPoint.y > height) {
            height = hit.pickedPoint.y;
            normal = hit.getNormal(true) ?? up;
          }
        } else if (max.y <= ray.origin.y && max.y > height) {
          height = max.y;
          normal = up;
        }
      }
    }
    shadow.position.set(x, height + lift, z);
    Quaternion.FromUnitVectorsToRef(up, normal, shadow.rotationQuaternion!);
    shadow.visibility = 1 / (1 + Math.max(0, feet - height) * .55);
  };
}

export function flashlightShadows(beam: SpotLight, casters: Mesh[]) {
  beam.shadowMinZ = .05;
  beam.shadowMaxZ = beam.range;
  const shadows = new ShadowGenerator(512, beam);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadows.bias = .0001;
  shadows.normalBias = .006;

  // Keep off-camera blockers, but skip rooms outside the flashlight's cone.
  const map = shadows.getShadowMap()!;
  map.renderList = casters;
  const planes = Frustum.GetPlanes(shadows.getTransformMatrix());
  const visible: Mesh[] = [];
  map.getCustomRenderList = () => {
    Frustum.GetPlanesToRef(shadows.getTransformMatrix(), planes);
    visible.length = 0;
    for (const mesh of casters) {
      if (mesh.isInFrustum(planes)) visible.push(mesh);
    }
    return visible;
  };
}
