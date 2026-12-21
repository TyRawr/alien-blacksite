import { grenadeArc } from "../game-core/grenade-arc";
import { starterBackpack } from "../game-core/backpack";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { expect, test } from "vitest";
import { createRobot } from "./robot";
import { createScene } from "./scene";

test("robot plants its feet, moves, freezes, jumps and resets without moving the player", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("anchor", scene);
    anchor.position.y = .9;
    let grounded = true;
    const model = createRobot(anchor, () => grounded);
    const boots = scene.transformNodes.filter(node => node.name === "robot-boot");
    const head = scene.getTransformNodeByName("robot-head")!;
    const initial = head.rotation.clone();
    expect(boots).toHaveLength(2);
    model.update(0,0,.2);
    scene.render();
    expect(head.rotation.equals(initial)).toBe(false);
    model.update(.08,0,.3);
    scene.render();
    expect(boots[1].position.y).toBeGreaterThan(boots[0].position.y);
    const frozen = boots[1].absolutePosition.clone();
    scene.render();
    expect(boots[1].absolutePosition.equalsWithEpsilon(frozen)).toBe(true);
    grounded = false;
    model.update(0,0,.3);
    scene.render();
    for (const boot of boots) expect(boot.position.y).toBeGreaterThan(.2);
    model.reset();
    scene.render();
    for (const boot of boots) expect(boot.position.y).toBeCloseTo(.107);
    expect(anchor.position.asArray()).toEqual([0,.9,0]);
    expect(anchor.isVisible).toBe(false);
  } finally {
    engine.dispose();
  }
});

test("robot aims from the shoulder to the cursor before rendering and releases the prop", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("anchor", scene);
    anchor.position.set(2,.9,3);
    const model = createRobot(anchor);
    const bag = starterBackpack();
    model.setEquipment(bag.equipped, 2);
    const target = new Vector3(5,0,5);
    model.aimWeapon(target);
    model.update(.3,0,.1);
    scene.render();
    anchor.rotation.y = .9;
    const tip = model.weaponTip()!;
    const shoulder = scene.transformNodes.filter(n => n.name === "robot-shoulder")[1].absolutePosition;
    const direction = new Vector3(tip.x,tip.y,tip.z).subtract(shoulder).normalize();
    expect(Vector3.Dot(direction, target.subtract(shoulder).normalize())).toBeCloseTo(1,5);
    model.setEquipment(bag.equipped, 3);
    expect(model.weaponTip()).toBeUndefined();
    expect(scene.getTransformNodeByName("pistol")!.isEnabled()).toBe(false);
  } finally {
    engine.dispose();
  }
});

test("equipment follows the selected item, quick melee and removal without rebuilding the robot", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const model = createRobot(new Mesh("player", scene));
    const { equipped, make } = starterBackpack();
    const count = scene.meshes.length;
    const active = (name: string) => scene.getTransformNodeByName("robot-" + name)!.isEnabled();
    const worn = ["helmet", "vest", "left-boot-armor", "right-boot-armor", "left-cuff", "right-cuff",
      "energy-core", "relay-1", "relay-2"];
    model.setEquipment(equipped, 2);
    for (const name of worn) expect(active(name), name).toBe(false);
    const items = ["helmet", "vest", "boots", "energyCore", "relay", "relay"] as const;
    items.forEach((key, i) => equipped.set(4+i, make(key)));
    equipped.set(0, { ...make("rifle"), attachments: { optic: make("optic"), chip: make("phaseChip") } });
    equipped.set(1, make("rifle"));
    equipped.get(2)!.attachments = { optic: make("optic") };
    model.setEquipment(equipped, 0);
    for (const name of worn) expect(active(name), name).toBe(true);
    expect(active("rifle-optic")).toBe(true);
    expect(active("phase-chip")).toBe(true);
    expect(active("pistol-optic")).toBe(false);
    model.setEquipment(equipped, 1);
    expect(active("rifle")).toBe(true);
    expect(active("rifle-optic")).toBe(false);
    expect(active("phase-chip")).toBe(false);
    model.setEquipment(equipped, 1, "windup");
    expect(active("blade")).toBe(true);
    expect(model.weaponTip()).toBeUndefined();
    model.setEquipment(equipped, 1);
    expect(active("blade")).toBe(false);
    expect(active("rifle")).toBe(true);
    model.setEquipment(equipped, 2);
    expect(active("pistol-optic")).toBe(true);
    expect(active("rifle")).toBe(false);
    equipped.set(1, make("shotgun"));
    model.setEquipment(equipped, 1);
    expect(active("shotgun")).toBe(true);
    expect(active("rifle")).toBe(false);
    expect(model.weaponTip()).toBeDefined();
    model.setEquipment(equipped, 1, "strike");
    expect(active("shotgun")).toBe(false);
    expect(active("blade")).toBe(true);
    delete equipped.get(2)!.attachments!.optic;
    model.setEquipment(equipped, 2);
    expect(active("pistol-optic")).toBe(false);
    equipped.clear();
    model.reset();
    model.setEquipment(equipped, -1);
    for (const name of [...worn, "blade", "rifle", "muzzle"]) expect(active(name), name).toBe(false);
    expect(scene.meshes).toHaveLength(count);
  } finally {
    engine.dispose();
  }
});

test.for(["rifle", "shotgun", "grenadeLauncher", "flamethrower"] as const)("%s aligns with both hands and the aim point, then releases the pistol arm", weapon => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const model = createRobot(new Mesh("player", scene));
    const { equipped, make } = starterBackpack();
    equipped.set(0, make(weapon));
    const target = new Vector3(0,0,5);
    model.setEquipment(equipped, 0);
    model.aimWeapon(target);
    scene.render();
    const point = (name: string) => scene.getTransformNodeByName("robot-" + name)!.absolutePosition;
    const hands = scene.transformNodes.filter(n => n.name === "robot-hand");
    expect(Vector3.Distance(hands[0].absolutePosition, point("rifle-support"))).toBeLessThan(.005);
    expect(Vector3.Distance(hands[1].absolutePosition, point("rifle-grip"))).toBeLessThan(.005);
    const tip = model.weaponTip()!;
    const axis = new Vector3(tip.x,tip.y,tip.z).subtract(point("long-gun")).normalize();
    if (weapon === "grenadeLauncher") {
      const launcher = scene.getTransformNodeByName("grenade-launcher")!;
      const parts = launcher.getChildMeshes();
      expect(parts.filter(part => part.name === "launcher-chamber")).toHaveLength(6);
      const bore = scene.getMeshByName("launcher-bore")!;
      const front = bore.getBoundingInfo().boundingBox.maximum.z;
      const exit = Vector3.TransformCoordinates(new Vector3(0, 0, front), bore.computeWorldMatrix(true));
      expect(Vector3.Distance(exit, point("rifle-muzzle"))).toBeLessThan(.0001);
      const { velocity } = grenadeArc(tip, target, -.9, 12);
      expect(axis.y).toBeGreaterThan(0);
      expect(Vector3.Dot(axis, new Vector3(velocity.x, velocity.y, velocity.z).normalize())).toBeCloseTo(1, 5);
    } else {
      expect(Vector3.Dot(axis, target.subtract(point("long-gun")).normalize())).toBeCloseTo(1,5);
    }
    model.setEquipment(equipped, 2);
    const arm = scene.transformNodes.filter(n => n.name === "robot-shoulder")[1];
    expect(arm.rotationQuaternion).toBeNull();
    expect(model.weaponTip()).toBeDefined();
  } finally {
    engine.dispose();
  }
});

test("dash lifts both boots together and pulses twin jets without shifting the collider", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("anchor", scene);
    let active = false;
    const robot = createRobot(anchor, () => true, () => active);
    const jets = scene.transformNodes.filter(node => node.name === "robot-jet");
    const boots = scene.transformNodes.filter(node => node.name === "robot-boot");
    scene.render();
    const standing = boots[0].absolutePosition.y;
    robot.update(.25,0,.1);
    scene.render();
    active = true;
    robot.update(.5,0,.04);
    scene.render();
    expect(jets).toHaveLength(2);
    expect(jets.every(jet => jet.isEnabled())).toBe(true);
    for (const jet of jets) {
      expect(jet.scaling.x).toBe(.4);
      expect(jet.scaling.z).toBe(.4);
      expect(jet.scaling.y).toBeGreaterThanOrEqual(.4 * .84);
      expect(jet.scaling.y).toBeLessThanOrEqual(.4 * 1.16);
      expect(jet.getChildMeshes().map(mesh => mesh.material?.name)).toEqual(["robot-flame", "robot-ember"]);
    }
    const length = jets[0].scaling.y;
    const hovering = boots.map(boot => boot.absolutePosition.clone());
    robot.update(.75,0,.05);
    scene.render();
    expect(jets[0].scaling.y).not.toBe(length);
    boots.forEach((boot, i) => {
      expect(boot.absolutePosition.y).toBeCloseTo(standing + .064, 4);
      expect(boot.absolutePosition.equalsWithEpsilon(hovering[i])).toBe(true);
    });
    expect(anchor.position.y).toBe(0);
    active = false;
    scene.render();
    expect(jets.some(jet => jet.isEnabled())).toBe(false);
    expect(boots[0].absolutePosition.y).toBeCloseTo(standing);
  } finally {
    engine.dispose();
  }
});
