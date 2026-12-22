import { barrelElevation } from "../game-core/grenade-arc";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { playerHeight } from "../game-core/player";
import type { ActorPosition } from "../game-core/room";
import { robotEquipment } from "./robot-equipment";
import { robotArmor } from "./robot-armor";

export function createRobot(anchor: Mesh, grounded = () => true, dashing = () => false, rising = () => false) {
  const scene = anchor.getScene();
  const plate = robotArmor(scene);
  function joint(parent: TransformNode, name: string, x = 0, y = 0, z = 0) {
    const node = new TransformNode("robot-" + name, scene);
    node.parent = parent;
    node.position.set(x,y,z);
    return node;
  }
  const root = joint(anchor, "feet", 0, -playerHeight / 2);
  const hips = joint(root, "hips", 0, .86);
  plate(hips, "seal", 0, 0, 0, .41,.19,.26,.75);
  plate(hips, "shell", 0,.04,.09, .36,.14,.14,.8);
  plate(hips, "yellow", 0,.04,.16, .105,.054,.025);
  const chest = joint(hips, "spine", 0,.07);
  for (let i = 0; i < 3; i++) plate(chest, i === 1 ? "steel" : "seal", 0,.05+i*.055,0, .29,.05,.23);
  plate(chest, "shell", 0,.31,0, .55,.36,.36,.68);
  plate(chest, "seal", 0,.34,.142, .42,.215,.115,.72);
  plate(chest, "ceramic", 0,.4,.16, .465,.134,.11,.75);
  plate(chest, "glass", 0,.39,.22, .18,.07,.028);
  plate(chest, "cyan", 0,.39,.236, .126,.023,.009);
  for (let i = 0; i < 3; i++) plate(chest,"steel",0,.26+i*.028,.2, .12+i*.024,.012,.014);
  // A compact power pack repeats the light bands and latches on the supply crate.
  plate(chest, "seal", 0,.32,-.192, .37,.37,.18);
  plate(chest, "shell", 0,.32,-.24, .31,.32,.13);
  plate(chest, "caution", 0,.235,-.308, .22,.049,.012);
  for (const s of [-1,1]) {
    plate(chest, "cyan", s*.109,.385,-.305, .022,.17,.02);
    plate(chest, "steel", s*.175,.32,-.23, .037,.28,.137);
  }
  const jets = [-1,1].map(sign => {
    const pod = joint(chest, "thruster", sign*.22,.32,-.28);
    pod.rotation.set(.4,0,sign*.18);
    plate(pod,"steel",0,0,0,.16,.32,.18,.85);
    plate(pod,"shell",0,.05,0,.175,.19,.19,.85);
    plate(pod,"cyan",0,-.09,0,.165,.035,.185);
    plate(pod,"seal",0,-.165,0,.19,.09,.2,.78);
    const jet = joint(pod, "jet", 0,-.21,0);
    jet.scaling.setAll(.4);
    plate(jet,"flame",0,-.32,0,.15,.64,.15,.12).rotation.x = Math.PI;
    plate(jet,"ember",0,-.12,0,.16,.24,.16,.68).rotation.x = Math.PI;
    return jet;
  });
  plate(chest,"seal",0,.52,0,.18,.13,.18);
  const head = joint(chest, "head", 0,.65,.035);
  plate(head, "seal", 0,-.016,0, .346,.287,.32,.76);
  plate(head, "ceramic", 0,.077,-.01, .373,.163,.355,.94);
  plate(head, "shell", 0,.158,-.035, .135,.026,.25);
  plate(head, "yellow", 0,.172,-.016, .064,.009,.155);
  plate(head, "glass", 0,0,.132, .357,.143,.146,.86);
  plate(head, "cyan", 0,.009,.206, .26,.035,.009);
  plate(head, "white", 0,.009,.212, .09,.019,.005);
  plate(head, "steel", 0,-.113,.128, .16,.057,.069,.75);
  for (const s of [-1,1]) {
    plate(head, "shell", s*.172,0,-.02, .07,.18,.16);
    plate(head, "cyan", s*.206,0,-.012, .01,.072,.04);
  }

  const limbs = [-1,1].map(sign => {
    const shoulder = joint(chest, "shoulder", sign*.333,.394);
    plate(shoulder, "seal", 0,0,.107, .145,.155,.31);
    const pad = joint(chest, "pauldron", sign*.342,.434);
    plate(pad, sign === 1 ? "yellow" : "ceramic", 0,0,0, .215,.17,.288,.94);
    plate(pad,"caution",0,.087,0,.15,.012,.085);
    plate(pad,"shell",0,-.063,0,.22,.056,.293);
    const elbow = joint(shoulder,"elbow",0,0,.285);
    plate(elbow,"steel",0,0,0,.157,.151,.144);
    plate(elbow,"shell",0,0,.149,.164,.18,.224);
    plate(elbow,"ceramic",0,.076,.148,.126,.041,.18);
    plate(elbow,"cyan",0,.102,.155,.071,.011,.035);
    const hand = joint(elbow,"hand",0,0,.336);
    plate(hand,"seal",0,-.025,0,.132,.144,.145);
    for (let i = 0; i < 3; i++) plate(hand,"steel",0,-.055+i*.04,.069,.112,.027,.032);
    const thigh = joint(root,"thigh");
    const shin = joint(root,"shin");
    const foot = joint(root,"boot");
    plate(thigh,"seal",0,-.19,0,.165,.406,.165);
    plate(thigh,"shell",0,-.16,0,.22,.265,.24,.81);
    plate(thigh,"steel",sign*.098,-.16,0,.029,.157,.138);
    plate(shin,"seal",0,-.16,0,.17,.45,.17);
    plate(shin,"yellow",0,-.016,.093,.149,.132,.087,.81);
    plate(shin,"shell",0,-.229,0,.215,.28,.228,.74);
    plate(shin,"ceramic",0,-.213,.094,.124,.187,.042,.72);
    plate(foot,"seal",0,-.066,.037,.206,.082,.33);
    plate(foot,"steel",0,-.01,.045,.204,.095,.311,.86);
    plate(foot,"shell",0,.014,.11,.197,.08,.185);
    return {sign, shoulder, elbow, hand, thigh, shin, foot};
  });
  const arm = limbs[1];
  const gear = robotEquipment(plate, head, chest, arm.hand, limbs);

  const fill = new HemisphericLight("robot-fill", new Vector3(.25, 1, .45), scene);
  fill.includedOnlyMeshes.push(...root.getChildMeshes());
  fill.intensity = 1.18;
  fill.groundColor.set(.22,.32,.42);
  let airborne = 0;
  let target: Required<ActorPosition> | undefined;
  let flinch = 0;
  let phase = 0, clock = 0, weight = 0, travelX = 0, travelZ = 0;
  // Solve the elbow in chest space, with the upper arm and forearm kept rigid.
  function reach({ shoulder, elbow, hand, sign }: typeof arm, grip: TransformNode) {
    const wrist = grip.position.applyRotationQuaternion(Quaternion.FromEulerVector(gear.longGun.rotation))
      .addInPlace(gear.longGun.position);
    const axis = wrist.subtract(shoulder.position);
    const a = elbow.position.z, b = hand.position.z;
    const distance = Math.min(a + b, Math.max(Math.abs(a - b), axis.length()));
    axis.normalize();
    const along = (a*a - b*b + distance*distance) / (2*distance);
    const pole = new Vector3(sign*.4,-1,0);
    pole.subtractInPlace(axis.scale(Vector3.Dot(pole,axis))).normalize();
    const upper = axis.scale(along).addInPlace(pole.scale(Math.sqrt(Math.max(0,a*a - along*along))));
    const lower = axis.scale(distance).subtractInPlace(upper).normalize();
    shoulder.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Forward(), upper.normalize(),
      shoulder.rotationQuaternion ?? Quaternion.Identity());
    const local = lower.applyRotationQuaternion(shoulder.rotationQuaternion.conjugate());
    elbow.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Forward(), local,
      elbow.rotationQuaternion ?? Quaternion.Identity());
  }
  function poseWeapon() {
    if (gear.blade.isEnabled()) {
      const swing = gear.strike === "windup" ? 1 : gear.strike === "strike" ? -1 : 0;
      arm.shoulder.rotation.set(swing ? .12 : .97, swing*.63, .12);
      arm.elbow.rotation.x = swing ? -.22 : -.74;
      return;
    }
    const longGun = gear.longGun.isEnabled();
    if (!longGun && !gear.pistol.isEnabled()) return;
    const pivot = longGun ? gear.longGun : arm.shoulder;
    pivot.rotation.setAll(0);
    if (target) {
      const world = chest.computeWorldMatrix(true);
      const aimPoint = new Vector3(target.x, target.y, target.z);
      if (gear.launcher.isEnabled()) {
        const base = Vector3.TransformCoordinates(pivot.position, world);
        const angle = barrelElevation(base, target, anchor.position.y - playerHeight / 2, gear.muzzle.position.z);
        aimPoint.subtractInPlace(base);
        aimPoint.y = 0;
        aimPoint.normalize().scaleInPlace(Math.cos(angle));
        aimPoint.y = Math.sin(angle);
        aimPoint.addInPlace(base);
      }
      const local = Vector3.TransformCoordinates(aimPoint, world.clone().invert()).subtractInPlace(pivot.position);
      pivot.rotation.set(-Math.atan2(local.y, Math.hypot(local.x,local.z)), Math.atan2(local.x,local.z), 0);
    }
    if (longGun) {
      reach(arm, gear.rifleGrip);
      reach(limbs[0], gear.support);
    } else arm.elbow.rotation.x = 0;
  }
  function segment(node: TransformNode, from: Vector3, to: Vector3) {
    node.position.copyFrom(from);
    const delta = to.subtract(from);
    node.scaling.y = delta.length() / .42;
    node.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Down(), delta.normalize(),
      node.rotationQuaternion ?? Quaternion.Identity());
  }
  function pose() {
    const boosting = dashing();
    root.position.y = -playerHeight / 2 + (boosting ? .064 : 0);
    const thrust = boosting || rising();
    jets.forEach((jet, i) => {
      jet.setEnabled(thrust);
      if (thrust) jet.scaling.y = jet.scaling.x * (1 + .16*Math.sin(clock*92 + i*2));
    });
    if (boosting) weight = airborne = 0;
    const sin = Math.sin(anchor.rotation.y), cos = Math.cos(anchor.rotation.y);
    const lateral = cos*travelX - sin*travelZ, forward = sin*travelX + cos*travelZ;
    const breath = Math.sin(clock*2.4);
    hips.position.y = .86 - .085*flinch + .009*breath - weight*(.057 + .033*Math.cos(phase*2));
    hips.rotation.y = -.12*weight*Math.sin(phase);
    chest.rotation.set(.035 + weight*forward*.13, .105*weight*Math.sin(phase), -lateral*weight*.11);
    head.rotation.set(-.025 + .028*breath, -chest.rotation.y + .09*Math.sin(clock*1.35)*(1-weight), 0);
    if (boosting) chest.rotation.x += .15;
    chest.rotation.x -= .22 * flinch;
    chest.rotation.z += .16 * flinch;
    head.rotation.x += .32 * flinch;
    head.rotation.z -= .24 * flinch;
    for (const {sign, shoulder, elbow, thigh, shin, foot} of limbs) {
      const swing = sign*Math.sin(phase)*weight*(1-airborne);
      const lift = Math.max(0, sign*Math.cos(phase))*weight*(1-airborne);
      shoulder.rotation.set(1.55 + .68*swing*forward, 0, sign*(.14 + airborne*.55));
      elbow.rotation.x = -.32 - weight*.65;
      const hip = new Vector3(sign*.13, hips.position.y, -sign*.13*Math.sin(hips.rotation.y));
      const ankle = new Vector3(
        sign*.15 + swing*lateral*.126,
        .107 + lift*.21 + airborne*(.19 + sign*.075),
        swing*forward*.35 + airborne*(sign*.145 - .09),
      );
      // Solve two equal-length links with the knee biased toward the toes.
      const axis = ankle.subtract(hip);
      const bend = Math.sqrt(Math.max(0,.42**2 - axis.lengthSquared()/4));
      axis.normalize();
      const pole = Vector3.Forward().subtractInPlace(axis.scale(axis.z)).normalize();
      const knee = Vector3.Center(hip,ankle).addInPlace(pole.scale(bend));
      segment(thigh, hip, knee);
      segment(shin, knee, ankle);
      foot.position.copyFrom(ankle);
      foot.rotation.set(-lift*swing*.58,sign*.09,0);
    }
    poseWeapon();
  }
  scene.onAfterAnimationsObservable.add(pose);
  anchor.isVisible = false;
  pose();
  return {
    reset() {
      flinch = phase = clock = weight = travelX = travelZ = airborne = 0;
      target = undefined;
      pose();
    },
    setEquipment(...args: Parameters<typeof gear.sync>) {
      const wasLongGun = gear.longGun.isEnabled();
      gear.sync(...args);
      // A shot can be sampled before the next animation frame after a swap.
      if (wasLongGun && !gear.longGun.isEnabled()) {
        for (const {shoulder, elbow} of limbs) {
          shoulder.rotationQuaternion = null;
          elbow.rotationQuaternion = null;
        }
      }
    },
    aimWeapon(point?: Required<ActorPosition>) { target = point; },
    weaponTip() {
      const muzzle = gear.longGun.isEnabled() ? gear.muzzle : gear.pistolTip;
      if (!muzzle.isEnabled()) return;
      poseWeapon();
      const {x,y,z} = muzzle.computeWorldMatrix(true).getTranslation();
      return {x,y,z};
    },
    update(dx: number, dz: number, seconds: number, reaction = 0) {
      flinch = reaction;
      clock += seconds;
      if (dashing()) return;
      const distance = Math.hypot(dx,dz);
      const moving = distance > .0001;
      const blend = 1 - Math.exp(-18*seconds);
      weight += ((moving ? 1 : 0) - weight)*blend;
      airborne += ((grounded() ? 0 : 1) - airborne)*blend;
      if (moving) {
        travelX = dx/distance;
        travelZ = dz/distance;
        phase = (phase + distance*2*Math.PI/3.2) % (2*Math.PI);
      }
    },
  };
}
