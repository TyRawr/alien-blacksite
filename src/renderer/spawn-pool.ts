import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateSphereVertexData } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import type { Enemy } from "../game-core/enemies";

// A shallow, uneven puddle with a raised bright lip around the darker center.
function puddle() {
  const data = new VertexData();
  const positions = [0, .016, 0], colors = [.18, .18, .18, 1], indices: number[] = [];
  const count = 32;
  for (const [radius, height, tint] of [[.55, .024, .45], [.88, .065, 1], [1, .008, .52]]) {
    const start = positions.length / 3;
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count;
      const r = radius * (1 + .1 * Math.cos(5 * a) + .07 * Math.sin(3 * a));
      positions.push(Math.cos(a) * r, height, Math.sin(a) * r);
      colors.push(tint, tint, tint, 1);
      const j = start + i, k = start + (i + 1) % count;
      if (start === 1) indices.push(0, k, j);
      else indices.push(j - count, k, j, j - count, k - count, k);
    }
  }
  data.positions = positions;
  data.colors = colors;
  data.indices = indices;
  data.normals = [];
  VertexData.ComputeNormals(positions, indices, data.normals);
  return data;
}

export function createSpawnPools(scene: Scene) {
  const geometry = puddle();
  const droplet = CreateSphereVertexData({ diameter: .12, segments: 2 });
  function liquid(name: string, hex: string) {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor = Color3.FromHexString(hex);
    material.emissiveColor = material.diffuseColor.scale(.24);
    material.specularPower = 24;
    return material;
  }
  const crimson = liquid("crawler-pool", "#ED2546");
  const violet = liquid("spitter-pool", "#B34DFF");

  return (enemy: Enemy, body: Mesh) => {
    const pool = new Mesh("spawn-pool", scene);
    geometry.applyToMesh(pool);
    pool.material = enemy.definition.projectile ? violet : crimson;
    pool.isPickable = false;
    // Leave the splash behind when a newly spawned enemy starts pursuing.
    pool.position.set(enemy.previous.x, enemy.position.y ?? 0, enemy.previous.z);
    pool.rotation.y = enemy.id * 2.4;
    const drops = Array.from({ length: 6 }, (_, i) => {
      const drop = new Mesh("spawn-drop", scene);
      droplet.applyToMesh(drop);
      drop.material = pool.material;
      drop.isPickable = false;
      const angle = i * Math.PI / 3 + pool.rotation.y;
      return { drop, dx: Math.cos(angle), dz: Math.sin(angle) };
    });
    let age = 0;
    function dispose() {
      pool.dispose();
      for (const { drop } of drops) drop.dispose();
    }
    return {
      dispose,
      update(seconds: number) {
        age += seconds;
        if (age >= 1.3) {
          dispose();
          return true;
        }
        const spread = 1 - Math.max(0, 1 - age / .32) ** 2;
        const drain = Math.min(1, (1.3 - age) / .64);
        const radius = (.28 + .57 * spread) * drain;
        pool.scaling.set(radius, drain, radius);
        if (age < .68 && enemy.health === enemy.definition.maxHealth &&
            (enemy.state === "Idle" || enemy.state === "Pursue")) {
          body.position.y -= enemy.definition.height * (1 - age / .68) ** 2;
        }
        drops.forEach(({ drop, dx, dz }, i) => {
          const t = (age - .12 - (i % 3) * .048) / (.7 + (i % 2) * .18);
          drop.setEnabled(t > 0 && t < 1);
          if (!drop.isEnabled()) return;
          const distance = .32 + t * (.54 + .1 * (i % 3));
          const arc = 4 * t * (1 - t);
          drop.position.set(pool.position.x + dx * distance, pool.position.y + arc * (.36 + .14 * (i % 3)),
            pool.position.z + dz * distance);
          drop.scaling.set(.85, .85 + Math.abs(t - .5) * 2, .85);
        });
        return false;
      },
    };
  };
}
