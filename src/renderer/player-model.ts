import { attachPistol } from "./pistol";
import "@babylonjs/core/Animations/animatable";
import "@babylonjs/loaders/glTF/2.0/glTFLoader";
import { GLTFLoaderAnimationStartMode } from "@babylonjs/loaders/glTF/glTFFileLoader";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { playerHeight } from "../game-core/player";
import modelUrl from "../alien-extract/player.glb?url";

const clipFps = 30;
const stride = 3.2; // World units per two-foot running cycle.

export async function loadPlayerModel(anchor: Mesh) {
  const scene = anchor.getScene();
  if (scene.isDisposed) return;
  const assets = await LoadAssetContainerAsync(modelUrl, scene, {
    pluginOptions: { gltf: { animationStartMode: GLTFLoaderAnimationStartMode.NONE, targetFps: clipFps } },
  });
  if (scene.isDisposed) {
    assets.dispose();
    return;
  }
  const idle = assets.animationGroups.find(group => group.name === "Idle");
  const run = assets.animationGroups.find(group => group.name === "Running");
  const body = assets.meshes.find(mesh => mesh.skeleton);
  if (!idle || !run || !body) {
    assets.dispose();
    throw new Error("Player model requires a skinned mesh, Idle and Running");
  }

  // Keep the glTF handedness conversion on its original root.
  const feet = new TransformNode("player-feet", scene);
  feet.parent = anchor;
  feet.position.y = -playerHeight / 2;
  const bounds = body.getBoundingInfo().boundingBox;
  feet.scaling.setAll(playerHeight / (bounds.maximum.y - bounds.minimum.y));
  assets.addAllToScene();
  for (const root of assets.rootNodes) root.parent = feet;
  for (const mesh of assets.meshes) mesh.isPickable = false;
  const pistol = attachPistol(scene, feet);

  const fill = new HemisphericLight("player-fill", Vector3.Up(), scene);
  fill.includedOnlyMeshes.push(body);
  fill.diffuse = new Color3(0.86, 0.94, 1);
  fill.groundColor = new Color3(0.32, 0.47, 0.62);
  fill.intensity = 1.6;

  // Sample paused groups from gameplay updates so menus freeze the pose.
  idle.start(true).pause();
  run.start(true).pause();
  let idleTime = 0, phase = 0, weight = 0;
  let travelX = 0, travelZ = 0, blend = 0;
  let lateral = 0, longitudinal = 0;
  const joint = (name: string) => scene.getTransformNodeByName("mixamorig:" + name);
  const hips = joint("Hips");
  const legs = ["Right", "Left"].map((side, index) => ({
    sign: index ? -1 : 1,
    thigh: joint(side + "UpLeg"),
    knee: joint(side + "Leg"),
    ankle: joint(side + "Foot"),
  }));

  // The pointer is projected after interpolation. Read its final yaw when
  // the clips have been sampled, once per update (also freezes menu poses).
  let pending = false;
  scene.onAfterAnimationsObservable.add(() => {
    if (!pending) return;
    pending = false;
    const sin = Math.sin(anchor.rotation.y), cos = Math.cos(anchor.rotation.y);
    lateral += (travelX * cos - travelZ * sin - lateral) * blend;
    longitudinal += (travelX * sin + travelZ * cos - longitudinal) * blend;
    // Preserve the authored forward run. Fade into shorter steps for
    // diagonals, strafing and backpedalling without rotating the torso.
    const amount = weight * Math.min(1, (1 - longitudinal) * 4);
    if (amount < .001 || !hips?.rotationQuaternion) return;
    const inverseHips = hips.rotationQuaternion.conjugate();
    const angle = phase * 2 * Math.PI;
    for (const { sign, thigh, knee, ankle } of legs) {
      if (!thigh?.rotationQuaternion || !knee?.rotationQuaternion || !ankle?.rotationQuaternion) continue;
      const swing = -sign * Math.cos(angle);
      const lift = Math.max(0, sign * Math.sin(angle));
      const bend = .72 + lift * .89 - .24 * swing * swing
        + .26 * Math.max(0, -sign * lateral * swing);
      const reach = .44 * longitudinal * swing + sign * .09 * Math.abs(lateral);
      // In this rig local +Y follows the bone and +X points left.
      // Widen the stance sideways so the feet can pass without crossing.
      const spread = .235 * lateral * swing + sign * .22 * Math.abs(lateral);
      const upper = Quaternion.RotationAxis(Vector3.Forward(), Math.PI - spread)
        .multiply(Quaternion.RotationAxis(Vector3.Right(), reach + bend / 2));
      const lower = Quaternion.RotationAxis(Vector3.Right(), -bend);
      const level = Quaternion.RotationAxis(Vector3.Forward(), Math.PI)
        .multiply(Quaternion.RotationAxis(Vector3.Right(), .68 - .32 * lift));
      const foot = upper.multiply(lower).conjugate().multiply(level);
      Quaternion.SlerpToRef(thigh.rotationQuaternion, inverseHips.multiply(upper), amount, thigh.rotationQuaternion);
      Quaternion.SlerpToRef(knee.rotationQuaternion, lower, amount, knee.rotationQuaternion);
      Quaternion.SlerpToRef(ankle.rotationQuaternion, foot, amount, ankle.rotationQuaternion);
    }
  });

  const pose = () => {
    pending = true;
    idle.weight = 1 - weight;
    run.weight = weight;
    idle.goToFrame(idle.from + idleTime * clipFps, true);
    run.goToFrame(run.from + phase * (run.to - run.from), true);
  };
  function reset() {
    feet.rotation.setAll(0);
    idleTime = phase = weight = 0;
    travelX = travelZ = lateral = longitudinal = blend = 0;
    pose();
  }
  reset();
  anchor.isVisible = false;
  return {
    reset,
    aimPistol: pistol?.aimAt,
    pistolTip: pistol?.tip,
    setPistol(enabled: boolean) { pistol?.setEnabled(enabled); },
    update(dx: number, dz: number, seconds: number, flinch = 0) {
      feet.rotation.set(-.1 * flinch, 0, .07 * flinch);
      const distance = Math.hypot(dx, dz);
      const moving = distance > 0.0001;
      idleTime = (idleTime + seconds) % ((idle.to - idle.from) / clipFps);
      phase = (phase + distance / stride) % 1;
      blend = 1 - Math.exp(-18 * seconds);
      weight += ((moving ? 1 : 0) - weight) * blend;
      if (moving) {
        travelX = dx / distance;
        travelZ = dz / distance;
      }
      pose();
    },
  };
}
