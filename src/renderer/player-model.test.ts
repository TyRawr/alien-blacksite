import { testCover } from "../physics/test-movement";
import { createProjectileView } from "./projectiles";
import { sidearm, createProjectiles } from "../game-core/projectiles";
import { createPlayer } from "../game-core/player";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { expect, test, vi } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { createScene } from "./scene";
import { loadPlayerModel } from "./player-model";
import { playerHeight } from "../game-core/player";

// Use the shipped asset without an HTTP server in the headless renderer.
vi.mock("../alien-extract/player.glb?url", () => vi.importActual<{ default: string }>("../alien-extract/player.glb?inline&url"));

test("Meshy rig idles, runs by distance, freezes and resets without moving the gameplay pivot", async () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("player", scene);
    anchor.position.y = playerHeight / 2;
    const view = await loadPlayerModel(anchor);
    expect(view).toBeDefined();
    expect(anchor.isVisible).toBe(false);
    const pistol = scene.getTransformNodeByName("pistol")!;
    expect(pistol.parent?.name).toBe("mixamorig:RightHand");
    view!.setPistol(true);
    expect(pistol.isEnabled()).toBe(true);
    const wrist = scene.getTransformNodeByName("mixamorig:RightHand")!;
    const elbow = scene.getTransformNodeByName("mixamorig:RightForeArm")!;
    const shoulder = scene.getTransformNodeByName("mixamorig:RightArm")!;
    const feet = scene.getTransformNodeByName("player-feet")!;
    function checkReach() {
      const upper = elbow.absolutePosition.subtract(shoulder.absolutePosition).normalize();
      const lower = wrist.absolutePosition.subtract(elbow.absolutePosition).normalize();
      expect(Vector3.Dot(upper, lower)).toBeGreaterThan(.96);
      expect(Vector3.Dot(lower, feet.forward)).toBeGreaterThan(.99);
    }
    const body = scene.meshes.find(m => m.skeleton)!;
    expect(body.isPickable).toBe(false);
    const idle = scene.getAnimationGroupByName("Idle")!;
    const run = scene.getAnimationGroupByName("Running")!;
    scene.render();
    checkReach();
    expect(idle.weight).toBe(1);
    expect(run.weight).toBe(0);
    view!.update(0, 0, 0.25);
    scene.render();
    expect(idle.getCurrentFrame()).toBeGreaterThan(idle.from);
    const frame = idle.getCurrentFrame();
    const held = pistol.absolutePosition.clone();
    scene.render();
    expect(idle.getCurrentFrame()).toBe(frame);
    view!.update(1, 0, 0.2);
    scene.render();
    checkReach();
    expect(run.weight).toBeGreaterThan(.95);
    expect(pistol.absolutePosition.equalsWithEpsilon(held)).toBe(false);
    expect(pistol.absolutePosition.subtract(wrist.absolutePosition).length()).toBeLessThan(.14);
    view!.setPistol(false);
    expect(pistol.isEnabled()).toBe(false);
    const elapsed = run.getCurrentFrame() - run.from;
    expect(elapsed).toBeGreaterThan(0);
    view!.update(0, 1, 0.125);
    scene.render();
    expect(wrist.absolutePosition.y).toBeLessThan(shoulder.absolutePosition.y - .15);
    expect(run.getCurrentFrame() - run.from).toBeCloseTo(2 * elapsed);
    expect(anchor.position.asArray()).toEqual([0, playerHeight / 2, 0]);
    view!.reset();
    scene.render();
    expect(run.weight).toBe(0);
    expect(idle.getCurrentFrame()).toBe(idle.from);
    expect(scene.skeletons).toHaveLength(1);
  } finally {
    engine.dispose();
  }
});

test("opened pistol loot replaces the crate and releases all pickup meshes on collection", async () => {
  const { createGearView } = await import("./gear");
  const { createEquipmentFactory } = await import("../game-core/items");
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const update = createGearView(scene);
    const count = scene.meshes.length;
    const position = { x: 0, z: 0 };
    const entry = { position, crate: true, item: createEquipmentFactory()("pistol") };
    const active = new Set([entry]);
    update(active, position, entry, true);
    expect(scene.getTransformNodeByName("pistol")).toBeNull();
    entry.crate = false;
    update(active, position, entry, true);
    expect(scene.getTransformNodeByName("pistol")?.parent?.name).toBe("gear-drop");
    active.clear();
    update(active, position, undefined, false);
    expect(scene.meshes).toHaveLength(count);
  } finally {
    engine.dispose();
  }
});

test("mouse turns control facing while the feet step along travel in every direction", async () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("player", scene);
    const rig = (await loadPlayerModel(anchor))!;
    rig.setPistol(true);
    const feet = scene.getTransformNodeByName("player-feet")!;
    const joint = (name: string) => scene.getTransformNodeByName("mixamorig:" + name)!.absolutePosition;
    // Sample the run cycle when the right foot leads. Aim changes after
    // interpolation, as it does when the client projects the pointer.
    function step(x: number, z: number, yaw = 0) {
      rig.reset();
      rig.update(x * 2, z * 2, .5);
      anchor.rotation.y = yaw;
      scene.render();
      const aim = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const arm = joint("RightHand").subtract(joint("RightForeArm")).normalize();
      expect(Vector3.Dot(arm, aim)).toBeGreaterThan(.99);
      expect(Vector3.Dot(feet.forward, aim)).toBeGreaterThan(.99);
      return joint("RightFoot").subtract(joint("RightUpLeg"));
    }
    expect(step(0, 1).z).toBeGreaterThan(.1);
    expect(step(0, -1).z).toBeLessThan(-.2);
    expect(step(1, 0).x - step(-1, 0).x).toBeGreaterThan(.2);
    expect(step(1, 0, -Math.PI / 2).x).toBeGreaterThan(.2);
    const diagonal = step(Math.SQRT1_2, -Math.SQRT1_2);
    expect(diagonal.x).toBeGreaterThan(.1);
    expect(diagonal.z).toBeLessThan(-.1);
    scene.render();
    expect(joint("RightFoot").subtract(joint("RightUpLeg")).equalsWithEpsilon(diagonal, .0001)).toBe(true);
  } finally {
    engine.dispose();
  }
});

test("the small pistol streak stays on the collision line as the hand turns", async () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("player", scene);
    anchor.position.y = playerHeight / 2;
    const rig = (await loadPlayerModel(anchor))!;
    rig.setPistol(true);
    const sync = createProjectileView(scene);
    const player = createPlayer({ x: 0, z: 0 });
    player.aim = { x: 0, z: 1 };
    scene.render();
    rig.aimPistol!({ x: 0, y: 0, z: 5 });
    player.shotOrigin = rig.pistolTip!()!;
    const tip = scene.getTransformNodeByName("pistol-muzzle")!.absolutePosition.clone();
    player.shotTarget = { x: 0, y: 0, z: 5 };
    const shots = createProjectiles(sidearm, 64, testCover([]));
    shots.step(player, true, 1 / 60);
    const [shot] = shots.active;
    expect(shot.position.x).toBeCloseTo(tip.x);
    expect(shot.position.z).toBeCloseTo(tip.z);
    expect(shot.height).toBeCloseTo(tip.y);
    sync(shots.active, 1);
    scene.render();
    const mesh = scene.getMeshByName("projectile")!;
    const box = mesh.getBoundingInfo().boundingBox;
    expect(box.extendSize.x * 2).toBeCloseTo(.06);
    expect(box.extendSize.y * 2).toBeCloseTo(.06);
    expect(box.extendSize.z * 2).toBeCloseTo(.65 / 3);
    const tail = Vector3.TransformCoordinates(new Vector3(0, 0, -.65 / 6), mesh.getWorldMatrix());
    expect(Vector3.Distance(tail, tip)).toBeLessThan(.0001);
    anchor.rotation.y = Math.PI;
    rig.aimPistol!({ x: 0, y: 0, z: -5 });
    scene.render();
    player.shotOrigin = rig.pistolTip!();
    expect(player.shotOrigin!.z).toBeLessThan(0);
    for (let i = 0; i < 20 && shots.active.size; i++) {
      shots.step(player, false, 1 / 60);
      sync(shots.active, 1, shots.impact);
      scene.render();
      if (!shots.active.size) break;
      const point = Vector3.TransformCoordinates(new Vector3(0, 0, .65 / 6), mesh.getWorldMatrix());
      const expected = Vector3.Lerp(tip, new Vector3(0, 0, 5), 1 - shot.height / tip.y);
      expect(Vector3.Distance(point, expected)).toBeLessThan(.0001);
    }
    expect(shots.impact?.point.x).toBeCloseTo(0);
    expect(shots.impact?.point.y).toBeCloseTo(0);
    expect(shots.impact?.point.z).toBeCloseTo(5);
  } finally {
    engine.dispose();
  }
});

test("the interpolated streak points down the flight path with its tip on the round", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const sync = createProjectileView(scene);
    const player = createPlayer({ x: 0, z: 0 });
    player.aim = { x: .6, z: .8 };
    player.shotTarget = { x: 3, y: 0, z: 4 };
    const shots = createProjectiles(sidearm);
    shots.step(player, true, 1 / 60);
    shots.step(player, false, 1 / 60);
    const [shot] = shots.active;
    sync(shots.active, .5);
    scene.render();
    const mesh = scene.getMeshByName("projectile")!;
    const tip = Vector3.TransformCoordinates(new Vector3(0, 0, .65 / 6), mesh.getWorldMatrix());
    expect(tip.x).toBeCloseTo((shot.previous.x + shot.position.x) / 2, 5);
    expect(tip.y).toBeCloseTo((sidearm.muzzleHeight + shot.height) / 2, 5);
    expect(tip.z).toBeCloseTo((shot.previous.z + shot.position.z) / 2, 5);
  } finally {
    engine.dispose();
  }
});

test("the posed arm and bore share the cursor line through idle, running and turns", async () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const anchor = new Mesh("player", scene);
    anchor.position.y = playerHeight / 2;
    const rig = (await loadPlayerModel(anchor))!;
    rig.setPistol(true);
    const joint = (name: string) => scene.getTransformNodeByName("mixamorig:Right" + name)!;
    const pistol = scene.getTransformNodeByName("pistol")!;
    for (const target of [new Vector3(0, 0, 5), new Vector3(3, 1.2, -2),
      new Vector3(-.2, 0, .1), new Vector3(-4, 2, 0)]) {
      anchor.rotation.y = Math.atan2(target.x, target.z);
      rig.update(target.x * .04, 0, .1);
      rig.aimPistol!(target);
      scene.render();
      const start = joint("Arm").absolutePosition;
      const line = target.subtract(start).normalize();
      const tip = rig.pistolTip!()!;
      for (const point of [joint("ForeArm").absolutePosition, joint("Hand").absolutePosition,
        new Vector3(tip.x, tip.y, tip.z)]) {
        expect(Vector3.Dot(point.subtract(start).normalize(), line)).toBeCloseTo(1, 5);
      }
      const bore = Vector3.TransformNormal(Vector3.Right(), pistol.getWorldMatrix()).normalize();
      expect(Vector3.Dot(bore, line)).toBeCloseTo(1, 5);
    }
  } finally {
    engine.dispose();
  }
});
