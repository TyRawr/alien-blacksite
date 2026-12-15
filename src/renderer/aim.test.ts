import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { expect, test, vi } from "vitest";
import { aimAt, createPlayer } from "../game-core/player";
import { testRoom } from "../game-core/room";
import { projectPointer } from "./aim";
import { createPlayerView } from "./player";
import { createScene } from "./scene";

test("floor rays and the indicator track the cursor through camera motion and resize", () => {
  const engine = new NullEngine();
  try {
    const { camera, scene } = createScene(engine);
    const player = createPlayer(testRoom.playerSpawn);
    const view = createPlayerView(camera, player.position);
    const arrow = scene.getMeshByName("aim")!;
    scene.render();
    for (const [width, height] of [[900, 500], [300, 600]]) {
      vi.spyOn(engine, "getRenderWidth").mockReturnValue(2 * width);
      vi.spyOn(engine, "getRenderHeight").mockReturnValue(2 * height);
      engine.onResizeObservable.notifyObservers(engine);
      const rect = { left: 30, top: 20, width, height };
      expect(projectPointer(camera, rect, { clientX: 29, clientY: 40 })).toBeUndefined();
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]) {
        view.update(testRoom.playerSpawn, { x: 1, z: 2 }, 0.75, 1 / 60);
        const target = projectPointer(camera, rect, {
          clientX: rect.left + width * u, clientY: rect.top + height * v,
        })!;
        aimAt(player, target, view.position);
        view.face(player.aim);
        scene.render();
        const projected = Vector3.TransformCoordinates(
          new Vector3(target.x, 0, target.z), scene.getTransformMatrix(),
        );
        expect(projected.x).toBeCloseTo(2 * u - 1, 4);
        expect(projected.y).toBeCloseTo(1 - 2 * v, 4);
        const forward = Vector3.TransformNormal(Vector3.Up(), arrow.getWorldMatrix());
        const delta = new Vector3(target.x - view.position.x, 0, target.z - view.position.z);
        expect(Vector3.Dot(forward, delta.normalize())).toBeCloseTo(1, 5);
      }
    }
  } finally {
    engine.dispose();
  }
});
