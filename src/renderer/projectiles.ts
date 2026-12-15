import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { Projectile } from "../game-core/projectiles";

export function createProjectileView(scene: Scene, hostile = false) {
  const length = 0.65;
  const meshes = new Map<Projectile, Mesh>();
  const name = hostile ? "enemy-projectile" : "projectile";
  const light = new StandardMaterial(name, scene);
  light.disableLighting = true;
  light.emissiveColor = hostile ? new Color3(1, 0.08, 0.62) : new Color3(0.6, 0.95, 1);

  return (active: ReadonlySet<Projectile>, alpha: number) => {
    for (const [shot, mesh] of meshes) {
      if (!active.has(shot)) {
        mesh.dispose();
        meshes.delete(shot);
      }
    }
    for (const shot of active) {
      let mesh = meshes.get(shot);
      if (!mesh) {
        mesh = CreateBox(name, { width: 0.18, height: 0.18, depth: length }, scene);
        mesh.material = light;
        mesh.isPickable = false;
        mesh.rotation.y = Math.atan2(shot.velocity.x, shot.velocity.z);
        meshes.set(shot, mesh);
      }
      const { previous, position } = shot;
      // The simulated point is the leading tip of the visible streak.
      const yaw = mesh.rotation.y;
      mesh.position.set(
        previous.x + alpha * (position.x - previous.x) - Math.sin(yaw) * length / 2,
        shot.height,
        previous.z + alpha * (position.z - previous.z) - Math.cos(yaw) * length / 2,
      );
    }
  };
}
