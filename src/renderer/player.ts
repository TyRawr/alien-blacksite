import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Player } from "../game-core/player";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder";
import type { Point } from "../game-core/room";

const flashlight = { range: 12, angle: Math.PI / 3, exponent: 16, intensity: 1.65 };

export function createPlayerView(camera: ArcRotateCamera, player: Player, surfaces: readonly Mesh[]) {
  const scene = camera.getScene();
  const mesh = CreateCapsule("player", { height: 1.8, radius: player.radius }, scene);
  const material = new StandardMaterial("player", scene);
  material.diffuseColor = new Color3(0.1, 1, 0.83);
  material.emissiveColor = new Color3(0, 0.26, 0.2);
  mesh.material = material;

  // Local +Z is the arrow's forward axis. Pitch only the light toward the floor.
  const beam = new SpotLight("flashlight", new Vector3(0, 0.45, 0),
    new Vector3(0, -0.3, 1).normalize(), flashlight.angle, flashlight.exponent, scene);
  beam.parent = mesh;
  beam.range = flashlight.range;
  beam.intensity = flashlight.intensity;
  beam.diffuse = new Color3(0.92, 0.96, 1);
  beam.specular = Color3.Black();
  beam.includedOnlyMeshes.push(...surfaces);

  function reset({ position, aim }: Player) {
    mesh.position.set(position.x, 0.9, position.z);
    camera.target.set(position.x, 0, position.z);
    face(aim);
  }
  reset(player);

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

  return { reset, update, face, beam, position: mesh.position };
}
