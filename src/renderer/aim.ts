import type { Camera } from "@babylonjs/core/Cameras/camera";
import { Ray } from "@babylonjs/core/Culling/ray.core";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import type { ActorPosition } from "../game-core/room";

export function projectPointer(
  camera: Camera,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
  pointer?: Pick<PointerEvent, "clientX" | "clientY">,
  planeY = 0,
): Required<ActorPosition> | undefined {
  if (!pointer || !rect.width || !rect.height) return;
  const x = pointer.clientX - rect.left;
  const y = pointer.clientY - rect.top;
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

  // Ray coordinates and viewport dimensions are both in CSS pixels.
  const ray = Ray.CreateNew(x, y, rect.width, rect.height, Matrix.IdentityReadOnly,
    camera.getViewMatrix(), camera.getProjectionMatrix());
  // Tall orthographic views can start below the aiming plane.
  if (ray.origin.y <= planeY && ray.direction.y < 0) {
    ray.origin.addInPlace(ray.direction.scale((planeY + 1 - ray.origin.y) / ray.direction.y));
  }
  const distance = ray.intersectsPlane(new Plane(0, 1, 0, -planeY));
  if (distance === null || distance < 0) return;
  return {
    y: planeY,
    x: ray.origin.x + distance * ray.direction.x,
    z: ray.origin.z + distance * ray.direction.z,
  };
}
