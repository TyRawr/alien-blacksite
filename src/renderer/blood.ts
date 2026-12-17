import "@babylonjs/core/Meshes/thinInstanceMesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Quaternion, Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { Scene } from "@babylonjs/core/scene";
import { segmentBlocked } from "../game-core/collision";
import type { Enemy } from "../game-core/enemies";
import type { Block, Point } from "../game-core/room";

const capacity = 1024;
const tau = 2 * Math.PI;

// One batch for both the airborne droplets and the wet marks they leave behind.
export function createBloodView(scene: Scene) {
  const mesh = CreateSphere("blood", { diameter: 1, segments: 2 }, scene);
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.doNotSyncBoundingInfo = true;
  const material = new StandardMaterial("blood", scene);
  material.emissiveColor.setAll(.31);
  material.specularColor.setAll(.32);
  material.specularPower = 36;
  mesh.material = material;
  const colors = new Float32Array(capacity * 4);
  mesh.thinInstanceSetBuffer("matrix", new Float32Array(capacity * 16), 16, false);
  mesh.thinInstanceSetBuffer("color", colors, 4, false);

  // Recycle oldest marks. Settled drops stay in the GPU buffer without updates.
  const moving = new Map<number, (now: number) => boolean>();
  let next = 0, time = 0;
  function reset() {
    moving.clear();
    next = time = mesh.thinInstanceCount = 0;
    mesh.setEnabled(false);
  }
  reset();

  function spray(enemy: Enemy, player: Point | undefined, solids: readonly Block[]) {
    const { x, z, y = 0 } = enemy.position;
    const lethal = enemy.health === 0;
    const spitter = !!enemy.definition.projectile;
    // Keep cosmetic variation independent of combat, loot and floor generation.
    let seed = Math.imul(enemy.id + 1, 2654435761) ^ Math.round(enemy.health * 100);
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const direction = player ? Math.atan2(x - player.x, z - player.z) : random() * tau;
    const count = lethal ? 32 : 8;
    const start = time;
    for (let i = 0; i < count; i++) {
      // Overlapping lobes spread into an asymmetric pool under a fallen enemy.
      const pool = lethal && i < 8;
      const angle = direction + (pool || i % 3 === 0 ? random() * tau : (random() - .5) * 1.55);
      const distance = pool ? random() * .32 : .18 + random() ** 2 * (lethal ? 1.65 : 1.08);
      const dx = Math.sin(angle) * distance, dz = Math.cos(angle) * distance;
      if (segmentBlocked(enemy.position, { x: x + dx, z: z + dz }, solids)) continue;
      const slot = next;
      next = (next + 1) % capacity;
      mesh.thinInstanceCount = Math.min(capacity, mesh.thinInstanceCount + 1);
      const size = pool ? .28 + random() * .35 : .045 + random() * .095;
      const stretch = pool ? 1.35 : 1 + random() * distance * 1.7;
      const shade = (pool ? .58 : .8) + random() * .2;
      const floor = y + .009 + random() * .004;
      const flight = pool ? 0 : .23 + random() * .26;
      const height = spitter ? .75 : .61;
      const rotation = Quaternion.RotationYawPitchRoll(angle, 0, 0);
      const scale = Vector3.One(), position = Vector3.Zero(), matrix = Matrix.Identity();
      moving.set(slot, now => {
        const age = now - start;
        const u = flight ? Math.min(1, age / flight) : 1;
        const rise = (1 - u) * (height + 4.905 * flight * age);
        position.set(x + u * dx, floor + rise, z + u * dz);
        const spread = Math.min(1, Math.max(0, (age - flight) / (pool ? .38 : .07)));
        const width = size * (pool ? .2 + .8 * spread : .62 + .38 * spread);
        scale.set(width, u < 1 ? width : .014, width * (1 + (stretch - 1) * spread));
        Matrix.ComposeToRef(scale, rotation, position, matrix);
        mesh.thinInstanceSetMatrixAt(slot, matrix, false);
        const value = shade * (1.55 - .55 * spread);
        colors.set(spitter ? [.69 * value, .07 * value, value, 1] : [value, .025 * value, .065 * value, 1], slot * 4);
        return spread < 1;
      });
    }
  }

  function update(seconds: number) {
    time += seconds;
    if (!moving.size) return;
    for (const [slot, animate] of moving) if (!animate(time)) moving.delete(slot);
    mesh.thinInstanceBufferUpdated("matrix");
    mesh.thinInstanceBufferUpdated("color");
    mesh.setEnabled(true);
  }
  return { spray, update, reset };
}
