import type { Camera } from "@babylonjs/core/Cameras/camera";
import { Ray } from "@babylonjs/core/Culling/ray.core";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import type { Point } from "../game-core/room";

const floor = new Plane(0, 1, 0, 0);

export function projectPointer(
  camera: Camera,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
  pointer?: Pick<PointerEvent, "clientX" | "clientY">,
): Point | undefined {
  if (!pointer || !rect.width || !rect.height) return;
  const x = pointer.clientX - rect.left;
  const y = pointer.clientY - rect.top;
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

  // Ray coordinates and viewport dimensions are both in CSS pixels.
  const ray = Ray.CreateNew(x, y, rect.width, rect.height, Matrix.IdentityReadOnly,
    camera.getViewMatrix(), camera.getProjectionMatrix());
  // In tall orthographic views the near plane can extend below the floor.
  // Back up along the same line so the floor is ahead of the ray.
  if (ray.origin.y <= 0 && ray.direction.y < 0) {
    ray.origin.addInPlace(ray.direction.scale((1 - ray.origin.y) / ray.direction.y));
  }
  const distance = ray.intersectsPlane(floor);
  if (distance === null || distance < 0) return;
  return {
    x: ray.origin.x + distance * ray.direction.x,
    z: ray.origin.z + distance * ray.direction.z,
  };
}
