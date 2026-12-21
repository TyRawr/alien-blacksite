import { createGrenade, grenadeLength } from "./launcher";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { Projectile } from "../game-core/projectiles";
import type { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { oval, spike, type XYZ } from "./crawler";

function spitGeometry() {
  const drops: VertexData[] = [];
  const mucus: XYZ = [.53, .79, .59];
  const film: XYZ = [.78, .92, .68];
  const glint: XYZ = [1, 1, .96];
  // Keep the leading surface at +.325, with a narrowing strand behind it.
  oval(drops, mucus, [0, 0, .155], [.25, .22, .34]);
  spike(drops, mucus, [0, 0, .12], [.028, .015, -.17], .205, .038);
  oval(drops, film, [.028, .015, -.16], [.084, .078, .115]);
  oval(drops, film, [-.018, -.018, -.285], [.056, .06, .08]);
  oval(drops, glint, [.035, .098, .163], [.068, .028, .112]);
  oval(drops, glint, [-.048, .093, .13], [.035, .031, .043]);
  return drops[0].merge(drops.slice(1));
}

export function createProjectileView(scene: Scene, hostile = false) {
  let flash: Mesh | undefined;
  const meshes = new Map<Projectile, Mesh>();
  const name = hostile ? "enemy-projectile" : "projectile";
  const light = new StandardMaterial(name, scene);
  const spit = hostile ? spitGeometry() : undefined;
  if (hostile) {
    light.alpha = .88;
    light.specularColor = new Color3(.95, 1, .94);
    light.specularPower = 52;
    light.emissiveColor = new Color3(.12, .17, .11);
  } else {
    light.disableLighting = true;
    light.emissiveColor = new Color3(.6, .95, 1);
  }

  return (active: ReadonlySet<Projectile>, alpha: number,
    impact?: { point: { x: number; y: number; z: number }; ticks: number }) => {
    if (impact) {
      if (!flash) {
        flash = CreateSphere("impact", { diameter: .22, segments: 5 }, scene);
        flash.material = light;
        flash.isPickable = false;
      }
      flash.setEnabled(true);
      flash.position.copyFromFloats(impact.point.x, impact.point.y, impact.point.z);
      flash.scaling.setAll(impact.ticks / 5);
    } else flash?.setEnabled(false);
    for (const [shot, mesh] of meshes) {
      if (!active.has(shot)) {
        mesh.dispose();
        meshes.delete(shot);
      }
    }
    for (const shot of active) {
      const scale = hostile ? 1 : shot.blast ? .24 : shot.pistol ? 1 / 3 : 0.5;
      const length = shot.explosion ? grenadeLength : .65 * scale;
      let mesh = meshes.get(shot);
      if (!mesh) {
        if (shot.explosion) {
          mesh = createGrenade(scene);
        } else if (spit) {
          mesh = new Mesh(name, scene);
          spit.applyToMesh(mesh);
        } else {
          mesh = CreateBox(name, { width: .18 * scale, height: .18 * scale, depth: length }, scene);
        }
        if (!shot.explosion) mesh.material = light;
        mesh.isPickable = false;
        mesh.rotation.y = Math.atan2(shot.velocity.x, shot.velocity.z);
        meshes.set(shot, mesh);
      }
      const { previous, position } = shot;
      // The simulated point is the leading tip of the visible streak.
      const { x, y = 0, z } = shot.velocity;
      mesh.rotation.x = -Math.atan2(y, Math.hypot(x, z));
      const speed = Math.hypot(x, y, z);
      const half = speed > 1e-6 ? length / (2 * speed) : 0;
      const previousHeight = shot.previousHeight ?? shot.height;
      mesh.position.set(
        previous.x + alpha * (position.x - previous.x) - x * half,
        previousHeight + alpha * (shot.height - previousHeight) - y * half,
        previous.z + alpha * (position.z - previous.z) - z * half,
      );
      // Keep the tail outside the barrel until the round has moved one streak length.
      if (shot.origin && half && (!shot.arc || y > 0)) {
        const { origin } = shot;
        const along = ((mesh.position.x - origin.x) * x + (mesh.position.y - origin.y) * y
          + (mesh.position.z - origin.z) * z) / (x * x + y * y + z * z);
        if (along < half) mesh.position.set(origin.x + x * half, origin.y + y * half, origin.z + z * half);
      }
    }
  };
}
