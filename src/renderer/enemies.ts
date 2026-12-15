import type { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { Enemy } from "../game-core/enemies";

export function createEnemyView(scene: Scene, beam?: SpotLight) {
  const red = new StandardMaterial("crawler", scene);
  red.diffuseColor = new Color3(0.68, 0.07, 0.13);
  red.emissiveColor = new Color3(0.025, 0, 0.005);
  red.specularColor = new Color3(0.06, 0.04, 0.04);
  const windup = new StandardMaterial("crawler-windup", scene);
  windup.disableLighting = true;
  windup.emissiveColor = new Color3(1, 0.68, 0.02);
  const charge = new StandardMaterial("crawler-charge", scene);
  charge.disableLighting = true;
  charge.emissiveColor = new Color3(0.8, 0.14, 1);
  const flash = new StandardMaterial("crawler-hit", scene);
  flash.disableLighting = true;
  flash.emissiveColor = Color3.White();
  const views = new Map<Enemy, { mesh: Mesh; health: number; remaining: number }>();

  return (active: ReadonlySet<Enemy>, seconds: number, alpha = 1) => {
    for (const [enemy, view] of views) {
      if (!active.has(enemy)) {
        view.mesh.dispose();
        views.delete(enemy);
      }
    }
    for (const enemy of active) {
      let view = views.get(enemy);
      if (!view) {
        const { radius, height, maxHealth } = enemy.definition;
        const mesh = CreateIcoSphere(`crawler-${enemy.id}`, {
          radius, radiusY: height / 2, subdivisions: 2, flat: true,
        }, scene);
        // Babylon removes disposed meshes from the light’s inclusion list.
        beam?.includedOnlyMeshes.push(mesh);
        view = { mesh, health: maxHealth, remaining: 0 };
        views.set(enemy, view);
      }
      const { position, previous } = enemy;
      view.mesh.position.x = previous.x + (position.x - previous.x) * alpha;
      view.mesh.position.z = previous.z + (position.z - previous.z) * alpha;
      view.remaining = enemy.health < view.health ? 0.065 : Math.max(0, view.remaining - seconds);
      view.health = enemy.health;
      const windingUp = enemy.state === "AttackWindup";
      const warning = enemy.definition.projectile ? charge : windup;
      const progress = windingUp
        ? 1 - enemy.attackRemaining / Math.max(enemy.definition.windupSeconds, 1e-6)
        : 0;
      view.mesh.scaling.setAll(windingUp ? 1.2 + 0.4 * progress : 1);
      view.mesh.position.y = enemy.definition.height * view.mesh.scaling.y / 2;
      view.mesh.material = view.remaining > 0 ? flash : windingUp ? warning : red;
    }
  };
}
