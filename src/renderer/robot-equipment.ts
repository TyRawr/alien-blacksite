import { createFlamethrower, flameMuzzle } from "./flamethrower";
import { createLauncher, launcherMuzzle } from "./launcher";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Gear } from "../game-core/backpack";
import { createPistol } from "./pistol";
import type { robotArmor } from "./robot-armor";

export type StrikePose = "windup" | "strike" | undefined;

export function robotEquipment(plate: ReturnType<typeof robotArmor>, head: TransformNode,
  chest: TransformNode, hand: TransformNode, legs: { sign: number; shin: TransformNode; foot: TransformNode }[]) {
  // Build the mounts once. A loadout change only toggles the fitted parts.
  function mount(parent: TransformNode, name: string, x = 0, y = 0, z = 0) {
    const node = new TransformNode("robot-" + name, parent.getScene());
    node.parent = parent;
    node.position.set(x, y, z);
    return node;
  }
  const helmet = mount(head, "helmet");
  plate(helmet, "shell", 0,.139,-.016, .444,.146,.419,.97);
  plate(helmet, "yellow", 0,.212,-.022, .09,.015,.345);
  plate(helmet, "steel", 0,.083,.189, .43,.059,.146);
  plate(helmet, "cyan", 0,.079,.263, .185,.014,.01);
  const vest = mount(chest, "vest");
  plate(vest, "seal", 0,.296,.204, .477,.334,.105,.74);
  plate(vest, "steel", 0,.363,.251, .464,.181,.07,.88);
  plate(vest, "shell", 0,.215,.239, .375,.128,.081,.82);
  plate(vest, "yellow", 0,.359,.29, .081,.128,.016);
  plate(vest, "glass", 0,.359,.301, .132,.064,.014);
  plate(vest, "cyan", 0,.359,.31, .081,.021,.01);
  for (const s of [-1,1]) {
    plate(helmet, "steel", s*.202,-.018,-.025, .077,.204,.189,.8);
    plate(helmet, "yellow", s*.241,-.006,-.025, .012,.093,.07);
    plate(vest, "shell", s*.235,.31,.005, .11,.304,.431,.76);
    plate(vest, "yellow", s*.218,.454,.16, .072,.057,.207);
    plate(vest, "steel", s*.212,.337,-.194, .052,.32,.13);
  }
  const boots = legs.map(({sign, shin, foot}) => {
    const side = sign < 0 ? "left" : "right";
    const toe = mount(foot, side + "-boot-armor");
    plate(toe, "shell", 0,-.046,.044, .245,.114,.359);
    plate(toe, "yellow", 0,.012,.146, .237,.093,.157,.94);
    plate(toe, "steel", 0,.057,.134, .183,.02,.08);
    const cuff = mount(shin, side + "-cuff");
    plate(cuff, "steel", 0,-.295,0, .231,.134,.254,.86);
    plate(cuff, "cyan", 0,-.268,.129, .133,.024,.012);
    return {toe, cuff};
  });
  const core = mount(chest, "energy-core", 0,.385,-.319);
  plate(core, "steel", 0,0,0, .184,.228,.098);
  plate(core, "glass", 0,0,-.05, .132,.189,.04);
  for (let i = -1; i <= 1; i++) plate(core, "cyan", 0,i*.056,-.074, .098,.037,.013);
  const relays = [-1,1].map((s,i) => {
    const relay = mount(chest, "relay-" + (i+1), s*.155,.47,-.271);
    plate(relay, "seal", 0,0,0, .094,.151,.106);
    plate(relay, "yellow", 0,.053,0, .097,.039,.11);
    plate(relay, "steel", 0,.133,0, .028,.132,.028);
    plate(relay, "cyan", 0,.195,0, .036,.04,.036);
    return relay;
  });

  const grip = mount(hand, "weapon-hand");
  const pistol = createPistol(grip);
  pistol.rotation.y = -Math.PI / 2;
  pistol.position.set(0,-.105,.074);
  const pistolTip = mount(pistol, "muzzle", 50,21,0);
  const blade = mount(grip, "blade", 0,0,.08);
  plate(blade, "yellow", 0,0,0, .092,.217,.04);
  plate(blade, "steel", 0,0,.156, .044,.103,.31);
  plate(blade, "cyan", 0,-.051,.16, .033,.013,.295);
  plate(blade, "steel", 0,.022,.327, .038,.068,.098).rotation.x = -.43;

  // Both long guns use a chest-relative mount so both arms can follow its grips.
  const longGun = mount(chest, "long-gun", .09,.344,.409);
  const rifle = mount(longGun, "rifle");
  plate(rifle, "seal", 0,0,.066, .118,.133,.706);
  plate(rifle, "shell", 0,.018,.187, .158,.151,.537);
  plate(rifle, "ceramic", 0,.081,.109, .163,.054,.32);
  plate(rifle, "steel", 0,.005,.51, .076,.085,.21);
  plate(rifle, "seal", 0,.002,.622, .119,.124,.146);
  plate(rifle, "yellow", 0,.002,.668, .123,.13,.025);
  plate(rifle, "seal", 0,-.135,.108, .092,.194,.104).rotation.x = -.16;
  for (const s of [-1,1]) plate(rifle, "cyan", s*.08,.026,.313, .012,.026,.198);

  // Short square receiver, ribbed fore-end, wide bore and under-barrel tube.
  const shotgun = mount(longGun, "shotgun", 0,-.024);
  plate(shotgun, "seal", 0,0,-.139, .125,.159,.344);
  plate(shotgun, "shell", 0,0,.089, .175,.184,.36);
  plate(shotgun, "yellow", 0,.073,.092, .18,.042,.32);
  plate(shotgun, "steel", 0,.024,.47, .12,.12,.46);
  plate(shotgun, "seal", 0,-.067,.412, .09,.084,.388);
  plate(shotgun, "seal", 0,-.088,.155, .168,.111,.272);
  for (let i = 0; i < 5; i++) plate(shotgun, "steel", 0,-.091,.056 + .05*i, .18,.12,.021);
  plate(shotgun, "seal", 0,.024,.692, .163,.163,.138);
  plate(shotgun, "yellow", 0,.024,.728, .17,.17,.026);
  plate(shotgun, "steel", 0,.024,.765, .139,.139,.016);
  plate(shotgun, "seal", 0,.024,.775, .103,.103,.012);
  plate(shotgun, "cyan", 0,.111,.688, .029,.021,.045);
  const torch = createFlamethrower(longGun);
  const launcher = createLauncher(longGun);
  const muzzle = mount(longGun, "rifle-muzzle", 0,0,.695);
  const rifleGrip = mount(longGun, "rifle-grip", .034,-.117,.012);
  const support = mount(longGun, "rifle-support", -.106,-.076,.108);
  function optic(parent: TransformNode, name: string, y: number, z: number) {
    const sight = mount(parent, name, 0,y,z);
    plate(sight, "seal", 0,0,0, .092,.084,.122);
    plate(sight, "cyan", 0,.006,.062, .058,.041,.012);
    return sight;
  }
  const pistolSight = optic(grip, "pistol-optic", .095,.095);
  const rifleSight = optic(longGun, "rifle-optic", .14,.052);
  const chip = mount(longGun, "phase-chip", .085,0,.103);
  plate(chip, "yellow", 0,0,0, .023,.079,.113);
  plate(chip, "cyan", .013,0,0, .009,.043,.073);

  let strike: StrikePose;
  function sync(equipped: ReadonlyMap<number, Gear>, selected: number, pose?: StrikePose) {
    strike = pose;
    const active = equipped.get(pose ? 3 : selected);
    const weapon = active?.definition;
    pistol.setEnabled(weapon === "pistol");
    longGun.setEnabled(["rifle", "shotgun", "grenadeLauncher", "flamethrower"].includes(weapon ?? ""));
    torch.setEnabled(weapon === "flamethrower");
    launcher.setEnabled(weapon === "grenadeLauncher");
    shotgun.setEnabled(weapon === "shotgun");
    muzzle.position.z = weapon === "flamethrower" ? flameMuzzle
      : weapon === "grenadeLauncher" ? launcherMuzzle : weapon === "shotgun" ? .781 : .695;
    rifle.setEnabled(weapon === "rifle");
    blade.setEnabled(weapon === "blade");
    pistolSight.setEnabled(weapon === "pistol" && !!active?.attachments?.optic);
    rifleSight.setEnabled(!!active?.attachments?.optic);
    chip.setEnabled(!!active?.attachments?.chip);
    helmet.setEnabled(equipped.has(4));
    vest.setEnabled(equipped.has(5));
    for (const {toe, cuff} of boots) {
      toe.setEnabled(equipped.has(6));
      cuff.setEnabled(equipped.has(6));
    }
    core.setEnabled(equipped.has(7));
    relays.forEach((relay,i) => relay.setEnabled(equipped.has(8+i)));
  }
  sync(new Map(), -1);
  return { sync, pistol, pistolTip, longGun, launcher, rifleGrip, support, muzzle, blade, get strike() { return strike; } };
}
