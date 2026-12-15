import { testMovement } from "../physics/test-movement";
import { createPlayer, movePlayer } from "../game-core/player";
import { Camera } from "@babylonjs/core/Cameras/camera";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { expect, test, vi } from "vitest";
import { createIsometricCamera } from "./camera";
import { createScene } from "./scene";

test("the scene keeps equal pixel scale on both axes after resize", () => {
  const engine = new NullEngine();
  try {
    const camera = createScene(engine).camera;
    expect(camera.mode).toBe(Camera.ORTHOGRAPHIC_CAMERA);
    for (const [width, height] of [[1200, 600], [600, 1200]]) {
      vi.spyOn(engine, "getRenderWidth").mockReturnValue(width);
      vi.spyOn(engine, "getRenderHeight").mockReturnValue(height);
      engine.onResizeObservable.notifyObservers(engine);
      const projection = camera.getProjectionMatrix().m;
      expect(width * projection[0]).toBeCloseTo(height * projection[5]);
    }
  } finally {
    engine.dispose();
  }
});

test("the room stays visible and an obstacle scales with the limiting dimension", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const box = scene.getMeshByName("obstacle-0")!;
    function obstacleWidth(width: number, height: number) {
      vi.spyOn(engine, "getRenderWidth").mockReturnValue(width);
      vi.spyOn(engine, "getRenderHeight").mockReturnValue(height);
      engine.onResizeObservable.notifyObservers(engine);
      scene.render();
      const project = (point: Vector3) =>
        Vector3.TransformCoordinates(point, scene.getTransformMatrix());
      for (const corner of scene.meshes.flatMap(mesh => mesh.getBoundingInfo().boundingBox.vectorsWorld)) {
        const { x, y, z } = project(corner);
        expect(Math.abs(z)).toBeLessThan(1);
        expect(Math.abs(x)).toBeLessThan(1);
        expect(Math.abs(y)).toBeLessThan(1);
      }
      const xs = box.getBoundingInfo().boundingBox.vectorsWorld.map(p => project(p).x);
      return (Math.max(...xs) - Math.min(...xs)) * width / 2;
    }

    const wide = obstacleWidth(1200, 600);
    expect(obstacleWidth(1200, 300)).toBeCloseTo(wide / 2);
    const square = obstacleWidth(600, 600);
    expect(square).toBeLessThan(wide);
    expect(obstacleWidth(300, 600)).toBeCloseTo(square / 2);
    expect(obstacleWidth(1200, 600)).toBeCloseTo(wide);
  } finally {
    engine.dispose();
  }
});

test("moving the target preserves the diagonal 45-degree elevation and distance", () => {
  const engine = new NullEngine();
  try {
    const target = new Vector3(1, 2, 3);
    const camera = createIsometricCamera(new Scene(engine), target, 12);
    for (const point of [target, new Vector3(-4, 0, 2)]) {
      camera.target.copyFrom(point);
      camera.getViewMatrix();
      const offset = camera.position.subtract(point);
      expect(offset.x).toBeCloseTo(6);
      expect(offset.z).toBeCloseTo(-6);
      expect(offset.y).toBeCloseTo(12 / Math.SQRT2);
    }
  } finally {
    engine.dispose();
  }
});

test.each([[0, 1], [0, -1], [-1, 0], [1, 0]])(
  "movement (%i, %i) projects along the requested screen axis",
  (right, up) => {
    const engine = new NullEngine();
    try {
      const { scene } = createScene(engine);
      scene.render();
      const player = createPlayer({ x: 0, z: 0 });
      movePlayer(player, { right, up }, 1, testMovement().movePlayer);
      const { x, z } = player.position;
      const projected = Vector3.TransformNormal(new Vector3(x, 0, z), scene.getTransformMatrix());
      const length = Math.hypot(projected.x, projected.y);
      expect(projected.x / length).toBeCloseTo(right);
      expect(projected.y / length).toBeCloseTo(up);
    } finally {
      engine.dispose();
    }
  },
);
