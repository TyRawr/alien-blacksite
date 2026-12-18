import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Camera } from "@babylonjs/core/Cameras/camera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";

export function createIsometricCamera(
  scene: Scene,
  target = Vector3.Zero(),
  distance = 10,
  viewSize = 8,
) {
  // Look across XZ from +X, -Z, with Y up. Leave camera controls detached.
  const camera = new ArcRotateCamera(
    "camera", -Math.PI / 4, Math.PI / 4, distance, target, scene,
  );
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA;

  const engine = scene.getEngine();
  let zoom = 1;
  function updateProjection() {
    const width = engine.getRenderWidth();
    const height = engine.getRenderHeight();
    if (!width || !height) return;

    // Fit a square on XZ. Its diagonal spans the view at 45° yaw.
    const halfHeight = (viewSize / (2 * zoom)) * Math.max(1, Math.SQRT2 * height / width);
    const halfWidth = halfHeight * width / height;
    camera.orthoLeft = -halfWidth;
    camera.orthoRight = halfWidth;
    camera.orthoTop = halfHeight;
    camera.orthoBottom = -halfHeight;
  }

  updateProjection();
  const resize = engine.onResizeObservable.add(updateProjection);
  camera.onDisposeObservable.add(() => resize.remove());
  return Object.assign(camera, { setZoom(value: number) { zoom = value; updateProjection(); } });
}
