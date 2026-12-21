import { playerShadow } from "./shadow";
import { addPlayerHighlight } from "./player-highlight";
import { createRobot } from "./robot";
import type { StrikePose } from "./robot-equipment";
import type { Gear } from "../game-core/backpack";
import { CreateLines } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { Scene } from "@babylonjs/core/scene";
import { halfArc, melee } from "../game-core/melee";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { playerHeight, type Player } from "../game-core/player";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder";
import type { ActorPosition, Point } from "../game-core/room";

const flashlight = { range: 12, angle: Math.PI / 3, exponent: 16, intensity: 1.65 };

export function createPlayerView(camera: ArcRotateCamera, player: Player, surfaces: readonly Mesh[], dashing = () => false) {
  const scene = camera.getScene();
  const mesh = CreateCapsule("player", { height: playerHeight, radius: player.radius }, scene);
  const material = new StandardMaterial("player", scene);
  material.diffuseColor = new Color3(0.1, 1, 0.83);
  material.emissiveColor = new Color3(0, 0.26, 0.2);
  mesh.material = material;

  // The capsule remains the shared pivot and the legacy model's loading fallback.
  const legacy = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("robot") === "0";
  const robot = legacy ? undefined : createRobot(mesh, () => player.grounded, dashing);
  const bindHighlight = addPlayerHighlight(mesh);
  let model: Awaited<ReturnType<typeof import("./player-model").loadPlayerModel>>;
  if (legacy && scene.getEngine().getRenderingCanvas()) {
    import("./player-model").then(module => module.loadPlayerModel(mesh)).then(view => {
      model = view;
      if (view) bindHighlight();
    }).catch(error => {
      if (!scene.isDisposed) console.warn("Player model unavailable, keeping capsule", error);
    });
  }

  // Local +Z is the arrow's forward axis. Pitch only the light toward the floor.
  const beam = new SpotLight("flashlight", new Vector3(0, 0.45, 0),
    new Vector3(0, -0.3, 1).normalize(), flashlight.angle, flashlight.exponent, scene);
  beam.parent = mesh;
  beam.range = flashlight.range;
  beam.intensity = flashlight.intensity;
  beam.diffuse = new Color3(0.92, 0.96, 1);
  beam.specular = Color3.Black();
  beam.includedOnlyMeshes.push(...surfaces);

  const updateShadow = playerShadow(mesh, player.radius, surfaces);
  let hitAge = Infinity;
  function reset(current: Player) {
    hitAge = Infinity;
    player = current;
    const { position, aim } = current;
    mesh.position.set(position.x, playerHeight / 2 + (position.y ?? 0), position.z);
    updateShadow(position.y ?? 0);
    camera.target.set(position.x, 0, position.z);
    face(aim);
    (robot ?? model)?.reset();
  }
  reset(player);

  const arrow = CreateCylinder("aim", {
    diameterTop: 0, diameterBottom: 0.1375, height: 0.275, tessellation: 12,
  }, scene);
  arrow.parent = mesh;
  arrow.rotation.x = Math.PI / 2;
  arrow.position.set(0, -0.6, 0.775);
  const yellow = new StandardMaterial("aim", scene);
  yellow.emissiveColor = new Color3(1, 0.85, 0.1);
  yellow.disableLighting = true;
  arrow.material = yellow;

  function update(previous: ActorPosition, current: ActorPosition, alpha: number, seconds: number, hit = false, followRate = 10) {
    hitAge = hit ? 0 : hitAge + seconds;
    const { x, z } = mesh.position;
    mesh.position.x = previous.x + (current.x - previous.x) * alpha;
    mesh.position.y = playerHeight / 2 + (previous.y ?? 0) * (1 - alpha) + (current.y ?? 0) * alpha;
    mesh.position.z = previous.z + (current.z - previous.z) * alpha;
    updateShadow(mesh.position.y - playerHeight / 2);
    // Fast compression, then a slower release over the underlying locomotion.
    const release = Math.max(0, 1 - (hitAge - .045) / .275);
    const flinch = hitAge < .045 ? .45 + .55 * hitAge / .045 : release * release;
    (robot ?? model)?.update(mesh.position.x - x, mesh.position.z - z, seconds, flinch);
    const follow = 1 - Math.exp(-followRate * seconds);
    camera.target.x += (mesh.position.x - camera.target.x) * follow;
    camera.target.z += (mesh.position.z - camera.target.z) * follow;
  }

  function face(aim: Point) {
    mesh.rotation.y = Math.atan2(aim.x, aim.z);
  }

  return { reset, update, face, beam, position: mesh.position,
    get hurtGlow() { return hitAge < .12; },
    aimWeapon(target?: Required<ActorPosition>) {
      robot?.aimWeapon(target);
      model?.aimPistol?.(target);
    },
    weaponTip(aim: Point) {
      // Apply this tick’s turn to the displayed pose before sampling.
      face(aim);
      return robot?.weaponTip() ?? model?.pistolTip?.();
    },
    setEquipment(equipped: ReadonlyMap<number, Gear>, selected: number, pose?: StrikePose) {
      robot?.setEquipment(equipped, selected, pose);
      model?.setPistol(!pose && equipped.get(selected)?.definition === "pistol");
    },
  };
}

export function createMeleeView(scene: Scene) {
  const points = [Vector3.Zero()];
  for (let i = 0; i <= 24; i++) {
    const angle = halfArc * (i / 12 - 1);
    points.push(new Vector3(Math.sin(angle) * melee.range, 0, Math.cos(angle) * melee.range));
  }
  points.push(Vector3.Zero());
  const arc = CreateLines("melee", { points }, scene);
  arc.color = new Color3(0.4, 1, 0.94);
  arc.isPickable = false;
  arc.setEnabled(false);
  return (strike?: { position: ActorPosition; aim: Point; range: number }) => {
    arc.setEnabled(!!strike);
    if (!strike) return;
    const { position, aim } = strike;
    arc.scaling.setAll(strike.range / melee.range);
    arc.position.set(position.x, (position.y ?? 0) + playerHeight / 2, position.z);
    arc.rotation.y = Math.atan2(aim.x, aim.z);
  };
}
