import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { Burst } from "../physics/explosion";

export function createExplosionView(scene: Scene) {
  function glow(name: string, hex: string) {
    const mat = new StandardMaterial(name, scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.FromHexString(hex);
    return mat;
  }
  const amber = glow("blast-amber", "#FF9626");
  const hot = glow("blast-hot", "#FFE8A3");

  function start({ point, radius }: Burst) {
    const core = CreateSphere("blast-core", { diameter: 1, segments: 6 }, scene);
    core.material = hot;
    const ring = CreateTorus("blast-ring", { diameter: 2, thickness: .055, tessellation: 40 }, scene);
    ring.material = amber;
    const sparks = Array.from({ length: 14 }, (_, i) => {
      const mesh = CreateSphere("blast-spark", { diameter: .095, segments: 2 }, scene);
      mesh.material = i % 3 ? amber : hot;
      const angle = i * 2.4;
      const direction = new Vector3(Math.sin(angle), .15 + (i % 5) * .25, Math.cos(angle)).normalize();
      return { mesh, direction };
    });
    const parts = [core, ring, ...sparks.map(s => s.mesh)];
    for (const mesh of parts) {
      mesh.isPickable = false;
      mesh.position.copyFromFloats(point.x, point.y, point.z);
    }
    ring.position.y += .045;
    let age = 0;
    return {
      dispose() { for (const mesh of parts) mesh.dispose(); },
      update(seconds: number, reduced: boolean) {
        age += seconds;
        const t = Math.min(1, age / .42);
        const expansion = 1 - (1 - t) ** 3;
        ring.scaling.setAll(radius * expansion);
        ring.visibility = 1 - t * t;
        core.scaling.setAll(radius * (.15 + .8 * expansion));
        core.visibility = reduced ? 0 : .78 * Math.max(0, 1 - t * 2);
        sparks.forEach(({ mesh, direction }, i) => {
          const distance = radius * expansion * (.45 + (i % 4) * .16);
          mesh.position.copyFromFloats(point.x, point.y - 4.9 * age * age, point.z);
          mesh.position.addInPlaceFromFloats(direction.x * distance, direction.y * distance, direction.z * distance);
          mesh.scaling.setAll(1.5 * (1 - t));
        });
        return t >= 1;
      },
    };
  }
  const active = new Set<ReturnType<typeof start>>();
  function reset() {
    for (const effect of active) effect.dispose();
    active.clear();
  }
  function update(bursts: readonly Burst[], seconds: number, reduced: boolean) {
    for (const burst of bursts) active.add(start(burst));
    for (const effect of active) {
      if (!effect.update(seconds, reduced)) continue;
      effect.dispose();
      active.delete(effect);
    }
  }
  return { update, reset };
}
