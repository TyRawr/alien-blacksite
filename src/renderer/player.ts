import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder";
import type { Point } from "../game-core/room";

export function createPlayerView(camera: ArcRotateCamera, spawn: Point, radius = 0.45) {
  const scene = camera.getScene();
  const mesh = CreateCapsule("player", { height: 1.8, radius }, scene);
  const material = new StandardMaterial("player", scene);
  material.diffuseColor = new Color3(0.1, 1, 0.83);
  material.emissiveColor = new Color3(0, 0.26, 0.2);
  mesh.material = material;
  function reset() {
    mesh.position.set(spawn.x, 0.9, spawn.z);
    camera.target.set(spawn.x, 0, spawn.z);
  }
  reset();

  const arrow = CreateCylinder("aim", {
    diameterTop: 0, diameterBottom: 0.55, height: 1.1, tessellation: 12,
  }, scene);
  arrow.parent = mesh;
  arrow.rotation.x = Math.PI / 2;
  arrow.position.set(0, -0.6, 1.55);
  const yellow = new StandardMaterial("aim", scene);
  yellow.emissiveColor = new Color3(1, 0.85, 0.1);
  yellow.disableLighting = true;
  arrow.material = yellow;

  function update(previous: Point, current: Point, alpha: number, seconds: number) {
    mesh.position.x = previous.x + (current.x - previous.x) * alpha;
    mesh.position.z = previous.z + (current.z - previous.z) * alpha;
    const follow = 1 - Math.exp(-10 * seconds);
    camera.target.x += (mesh.position.x - camera.target.x) * follow;
    camera.target.z += (mesh.position.z - camera.target.z) * follow;
  }

  function face(aim: Point) {
    mesh.rotation.y = Math.atan2(aim.x, aim.z);
  }

  return { reset, update, face, position: mesh.position };
}
