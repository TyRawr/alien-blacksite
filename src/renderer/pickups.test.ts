import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test } from "vitest";
import type { Pickup } from "../game-core/loot";
import { createPickupView } from "./pickups";
import { createScene } from "./scene";

test("pickup icons have distinct shapes facing the camera and release all meshes", () => {
  const engine = new NullEngine();
  try {
    const { scene, camera } = createScene(engine);
    const baseline = scene.meshes.length;
    const sync = createPickupView(scene);
    const active = new Set<Pickup>();
    for (const type of ["health", "ammo", "energy"] as const) {
      active.add({ definition: { type, amount: 25 }, position: { x: 0, z: 0 } });
    }
    sync(active);
    sync(active);
    scene.render();
    for (const [type, count] of [["health", 3], ["ammo", 7], ["energy", 4]] as const) {
      const meshes = scene.getTransformNodeByName("pickup-" + type)!.getChildMeshes();
      expect(meshes).toHaveLength(count);
      const depth = meshes[1].absolutePosition.subtract(meshes[0].absolutePosition);
      expect(depth.dot(camera.target.subtract(camera.position).normalize())).toBeCloseTo(-0.07);
    }
    active.clear();
    sync(active);
    expect(scene.meshes.length).toBe(baseline);
    expect(scene.getTransformNodeByName("pickup-health")).toBeNull();
  } finally {
    engine.dispose();
  }
});
