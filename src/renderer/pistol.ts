import type { ActorPosition } from "../game-core/room";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";

// Layered, clipped silhouettes in the same side view as the inventory icon.
export function createPistol(parent: TransformNode) {
  const scene = parent.getScene();
  const root = new TransformNode("pistol", scene);
  root.parent = parent;
  root.scaling.setAll(.005);
  function panel(name: string, hex: string, width: number, outline: number[][]) {
    const mesh = new Mesh(name, scene);
    mesh.parent = root;
    mesh.isPickable = false;
    let mat = scene.getMaterialByName(name);
    if (!mat) {
      const finish = new StandardMaterial(name, scene);
      finish.diffuseColor = Color3.FromHexString(hex);
      finish.emissiveColor = finish.diffuseColor.scale(name === "pistol-light" ? 1 : .45);
      finish.specularColor.setAll(.22);
      mat = finish;
    }
    mesh.material = mat;
    const data = new VertexData();
    const n = outline.length;
    data.positions = [-width, width].flatMap(z => outline.flatMap(([x, y]) => [x, y, z]));
    const indices = [];
    for (let i = 1; i < n - 1; i++) indices.push(0, i, i + 1, n, n + i + 1, n + i);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      indices.push(i, n + i, j, j, n + i, n + j);
    }
    data.indices = indices;
    data.applyToMesh(mesh);
    mesh.convertToFlatShadedMesh();
  }
  const graphite = "#293441";
  panel("pistol-shell", graphite, 6, [[-12,10],[42,10],[49,17],[49,28],[44,33],[-10,33],[-15,28],[-15,15]]);
  panel("pistol-shell", graphite, 5, [[-13,-19],[2,-19],[12,12],[-5,12]]);
  panel("pistol-trim", "#526274", 6.4, [[-15,-20],[3,-20],[4,-16],[-14,-16]]);
  panel("pistol-trim", "#526274", 5, [[12,6],[34,6],[39,11],[12,11]]);
  panel("pistol-inset", "#EDF5FA", 6.6, [[2,21],[35,21],[43,33.4],[12,33.4]]);
  // Twin diagonal suit markings across the ceramic inset.
  for (const x of [24, 29]) {
    panel("pistol-shell", graphite, 6.8, [[x,21],[x+2,21],[x+11,33.5],[x+9,33.5]]);
  }
  panel("pistol-trim", "#526274", 6.5, [[7,14],[31,14],[34,17],[10,17]]);
  panel("pistol-light", "#31F5FF", 7, [[-10,21],[-4,21],[6,33.6],[0,33.6]]);
  panel("pistol-trim", "#526274", 6.3, [[38,12],[45,12],[50,17],[50,24],[47,24]]);
  return root;
}

// The supplied rig has no finger tracks. Pose the right arm after sampling the
// clips and keep the prop local to the animated wrist, including during runs.
export function attachPistol(scene: Scene, feet: TransformNode) {
  const hand = scene.getTransformNodeByName("mixamorig:RightHand");
  const forearm = scene.getTransformNodeByName("mixamorig:RightForeArm");
  const upperArm = forearm?.parent;
  if (!hand || !forearm || !(upperArm instanceof TransformNode) ||
      !(upperArm.parent instanceof TransformNode)) return;
  const shoulder = upperArm.parent;
  const pistol = createPistol(hand);
  const muzzle = new TransformNode("pistol-muzzle", scene);
  muzzle.parent = pistol;
  muzzle.position.set(50, 21, 0);
  // The prop swaps X and Y. Center the bore on the arm's local +Y axis.
  pistol.position.set(-muzzle.position.y * pistol.scaling.y, .09, 0);
  pistol.rotationQuaternion = Quaternion.RotationAxis(new Vector3(1, 1, 0).normalize(), Math.PI);
  // Angle the palm down onto the grip while preserving the barrel axis.
  const grip = Quaternion.RotationAxis(Vector3.Forward(), Math.PI / 6);
  const inverseGrip = grip.conjugate();
  pistol.position.rotateByQuaternionToRef(inverseGrip, pistol.position);
  pistol.rotationQuaternion = inverseGrip.multiply(pistol.rotationQuaternion);
  pistol.setEnabled(false);
  const inverse = Matrix.Identity();
  const up = new Vector3(), forward = new Vector3(), side = new Vector3();
  let target: Required<ActorPosition> | undefined;
  const poseArm = () => {
    if (!pistol.isEnabled()) return;
    shoulder.computeWorldMatrix(true).invertToRef(inverse);
    // Keep roll relative to the torso even when aiming nearly straight down.
    Vector3.TransformNormalToRef(Vector3.UpReadOnly, inverse, up);
    Vector3.TransformNormalToRef(feet.forward, inverse, forward);
    Vector3.CrossToRef(up, forward, side);
    if (target) {
      Vector3.TransformCoordinatesFromFloatsToRef(target.x, target.y, target.z, inverse, up);
      up.subtractInPlace(upperArm.position);
      if (up.lengthSquared() > 1e-8) forward.copyFrom(up);
    }
    forward.normalize();
    Vector3.CrossToRef(forward, side, up);
    if (up.lengthSquared() < 1e-8) {
      Vector3.TransformNormalToRef(Vector3.UpReadOnly, inverse, up);
    }
    up.normalize();
    Vector3.CrossToRef(up, forward, side);
    side.normalize();
    // Both arm segments extend along local Y on the supplied rig.
    Quaternion.RotationQuaternionFromAxisToRef(up, forward, side, upperArm.rotationQuaternion!);
    forearm.rotationQuaternion!.set(0, 0, 0, 1);
    hand.rotationQuaternion!.copyFrom(grip);
  };
  scene.onAfterAnimationsObservable.add(poseArm);
  return {
    aimAt(point?: Required<ActorPosition>) { target = point; },
    setEnabled(enabled: boolean) { pistol.setEnabled(enabled); },
    tip() {
      if (!pistol.isEnabled()) return;
      poseArm();
      const { x, y, z } = muzzle.computeWorldMatrix(true).getTranslation();
      return { x, y, z };
    },
  };
}
