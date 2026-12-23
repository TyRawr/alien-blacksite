import { Constants } from "@babylonjs/core/Engines/constants";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { createPlayer } from "../game-core/player";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { junction } from "../game-core/templates";
import { createFacility } from "../game-core/facility";
import { createMeleeView, createPlayerView } from "./player";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test, vi } from "vitest";
import { roomSolids } from "../game-core/collision";
import { instantiateRoom, combatTemplate, perimeter, rotations, testRoom } from "../game-core/room";
import { createScene } from "./scene";

test("renders a lit rectangular floor, four tall walls and distinct obstacles", () => {
  const engine = new NullEngine();
  try {
    const room = { ...testRoom, width: 26, depth: 18, sockets: [] };
    const { scene } = createScene(engine, room);
    scene.render();
    expect(scene.activeCamera).toBeTruthy();
    const floor = scene.getMeshByName("ground")!.getBoundingInfo().boundingBox;
    expect(floor.minimumWorld.asArray()).toEqual([-13, 0, -9]);
    expect(floor.maximumWorld.asArray()).toEqual([13, 0, 9]);
    expect(perimeter(room)).toHaveLength(4);
    expect(scene.getMeshByName("wall-0")!.material)
      .not.toBe(scene.getMeshByName("obstacle-0")!.material);
    for (const [name, blocks] of Object.entries({
      wall: perimeter(room), obstacle: room.obstacles,
    })) {
      blocks.forEach((block, index) => {
        const mesh = scene.getMeshByName(`${name}-${index}`)!;
        const bounds = mesh.getBoundingInfo().boundingBox;
        expect(bounds.minimumWorld.y).toBeCloseTo(floor.maximumWorld.y);
        expect(bounds.maximumWorld.y).toBeCloseTo(block.height);
        expect(bounds.centerWorld.x).toBeCloseTo(block.x);
        expect(bounds.centerWorld.z).toBeCloseTo(block.z);
        expect(bounds.extendSizeWorld.x * 2).toBeCloseTo(block.width);
        expect(bounds.extendSizeWorld.z * 2).toBeCloseTo(block.depth);
      });
    }
  } finally {
    engine.dispose();
  }
});

test("the capsule interpolates and the camera follows without rotating", () => {
  const engine = new NullEngine();
  try {
    const { scene, camera, flashlightSurfaces } = createScene(engine);
    const spawn = testRoom.playerSpawn;
    const pose = [camera.alpha, camera.beta, camera.radius];
    const { update } = createPlayerView(camera, createPlayer(spawn), flashlightSurfaces);
    scene.render();
    const mesh = scene.getMeshByName("player")!;
    expect(mesh.position.asArray()).toEqual([spawn.x, 0.9, spawn.z]);
    expect(mesh.getBoundingInfo().boundingBox.minimumWorld.y).toBeCloseTo(0);
    update(spawn, { x: 3, z: -3 }, 0.5, 1 / 60);
    scene.render();
    expect(mesh.position.asArray()).toEqual([5, 0.9, -5]);
    expect(camera.target.x).toBeGreaterThan(5);
    expect(camera.target.x).toBeLessThan(7);
    expect(camera.target.z).toBeCloseTo(-camera.target.x);
    expect([camera.alpha, camera.beta, camera.radius]).toEqual(pose);
  } finally {
    engine.dispose();
  }
});

test("translated floor, camera and closed or open door geometry match collision", () => {
  const engine = new NullEngine();
  try {
    const room = instantiateRoom(combatTemplate, { x: -31, z: 24 });
    room.sockets[0].open = true;
    const { scene, camera } = createScene(engine, room);
    scene.render();
    expect(camera.target.asArray()).toEqual([-31, room.wallHeight / 2, 24]);
    expect(scene.getMeshByName("ground")!.position.asArray()).toEqual([-31, 0, 24]);
    const meshes = scene.meshes.filter(m => m.name !== "ground" && m.isPickable);
    expect(meshes.filter(m => m.name.startsWith("gate-"))).toHaveLength(1);
    const solids = roomSolids(room);
    expect(meshes).toHaveLength(solids.length);
    for (const block of solids) {
      const mesh = meshes.find(m => m.position.x === block.x && m.position.z === block.z)!;
      const bounds = mesh.getBoundingInfo().boundingBox;
      expect(bounds.extendSizeWorld.x * 2).toBeCloseTo(block.width);
      expect(bounds.extendSizeWorld.z * 2).toBeCloseTo(block.depth);
    }
  } finally {
    engine.dispose();
  }
});

test("connected rooms share cool fill and directional light without changing framing", () => {
  const engine = new NullEngine({
    renderWidth: 1280, renderHeight: 720, textureSize: 512,
    deterministicLockstep: false, lockstepMaxSteps: 4,
  });
  try {
    const rooms = createFacility();
    const { scene, camera } = createScene(engine, rooms[0], rooms.slice(1));
    scene.render();
    expect(scene.lights).toHaveLength(2 + rooms.length);
    const [fill, key] = scene.lights;
    expect(fill).toBeInstanceOf(HemisphericLight);
    expect(key).toBeInstanceOf(DirectionalLight);
    expect(fill.intensity).toBeGreaterThan(0);
    expect(fill.intensity).toBeLessThan(key.intensity);
    expect((fill as HemisphericLight).groundColor.r).toBeGreaterThan(0);
    const { x, y, z } = (key as DirectionalLight).direction;
    expect(y).toBeLessThan(0);
    expect(-x).toBeGreaterThan(z);
    expect(z).toBeGreaterThan(0);
    for (const light of [fill, key]) {
      expect(light.diffuse.b).toBeGreaterThan(light.diffuse.r);
    }

    expect(camera.radius).toBe(28);
    expect(camera.orthoTop).toBeCloseTo(14 / 1.1);
    const floors = scene.meshes.filter(mesh => mesh.name === "ground");
    expect(floors).toHaveLength(3);
    floors.forEach((mesh, i) => {
      const { origin, width, depth } = rooms[i];
      const bounds = mesh.getBoundingInfo().boundingBox;
      expect(bounds.centerWorld.asArray()).toEqual([origin.x, 0, origin.z]);
      expect(bounds.extendSizeWorld.asArray()).toEqual([width / 2, 0, depth / 2]);
      expect(mesh.material).toBe(floors[0].material);
      expect(mesh.lightSources).toHaveLength(3);
      expect(mesh.lightSources).toContain(fill);
      expect(mesh.lightSources).toContain(key);
    });
  } finally {
    engine.dispose();
  }
});

test("wall fixtures and floor pools match previews after translation and repeated updates", () => {
  const engine = new NullEngine();
  try {
    const rooms = createFacility();
    const original = structuredClone(rooms);
    const { scene, updateBarriers, updateExtraction } = createScene(engine, rooms[0], rooms.slice(1));
    const strips = scene.meshes.filter(m => m.name.startsWith("strip-"));
    const pools = scene.lights.filter(l => l.name.startsWith("pool-"));
    expect(pools).toHaveLength(3);
    expect(strips).toHaveLength(22);
    const colors = new Set<string>();
    for (const [i, room] of rooms.entries()) {
      const { scene: preview } = createScene(engine, createFacility(room.id)[0]);
      preview.render();
      const pool = scene.getLightByName(`pool-${room.id}`)!;
      const localPool = preview.getLightByName(pool.name)!;
      const floor = scene.meshes.filter(m => m.name === "ground")[i];
      expect(pool.includedOnlyMeshes).toHaveLength(1);
      expect(pool.includedOnlyMeshes[0]).toBe(floor);
      expect(pool.diffuse.equals(localPool.diffuse)).toBe(true);
      colors.add(pool.diffuse.toHexString());
      const offset = floor.position;
      expect(pool.getAbsolutePosition().subtract(offset)
        .equalsWithEpsilon(localPool.getAbsolutePosition(), 1e-6)).toBe(true);
      const local = preview.meshes.filter(m => m.name.startsWith("strip-"));
      const placed = strips.filter(m => m.material?.name.endsWith(`-${room.id}`));
      expect(placed).toHaveLength(local.length);
      expect(local.filter(m => m.name === "strip-housing")).toHaveLength(2);
      scene.render();
      placed.forEach((mesh, j) => {
        expect(mesh.isPickable).toBe(false);
        const pos = mesh.getAbsolutePosition().subtract(offset);
        expect(pos.equalsWithEpsilon(local[j].getAbsolutePosition(), 1e-5)).toBe(true);
        const inset = mesh.name === "strip-panel" ? 0.065 : 0;
        expect(Math.abs(pos.z)).toBeCloseTo(room.depth / 2 - room.wallThickness - inset);
        expect(mesh.getBoundingInfo().boundingBox.maximumWorld.y).toBeLessThan(room.wallHeight);
      });
      preview.dispose();
    }
    expect(colors.size).toBe(3);
    for (const locked of [true, false, true, false]) {
      updateBarriers(locked ? [rooms[1].obstacles[0]] : undefined);
      updateExtraction(!locked);
      scene.render();
      expect(scene.meshes.filter(m => m.name.startsWith("strip-"))).toEqual(strips);
      expect(scene.lights.filter(l => l.name.startsWith("pool-"))).toEqual(pools);
    }
    expect(rooms).toEqual(original);
  } finally {
    engine.dispose();
  }
});

test("translated Entry displays the sloped ramp, deck and individual treads", () => {
  const engine = new NullEngine();
  try {
    const room = instantiateRoom(createFacility("entry")[0], { x: 20, z: -10 });
    const { scene } = createScene(engine, room);
    scene.render();
    const ramp = scene.getMeshByName("ramp")!;
    const points = ramp.getVerticesData("position")!;
    expect(ramp.position.asArray()).toEqual([21, 0, -6]);
    for (let i = 0; i < points.length; i += 3) {
      if (points[i] < 0) expect(points[i + 1]).toBe(0);
    }
    for (const [name, height] of [["ramp", 0.75], ["platform-0", 0.75],
      ["step-0", 0.5], ["step-1", 0.25]] as const) {
      const bounds = scene.getMeshByName(name)!.getBoundingInfo().boundingBox;
      expect(bounds.maximumWorld.y).toBeCloseTo(height);
      expect(bounds.centerWorld.z).toBeCloseTo(-6);
    }
  } finally {
    engine.dispose();
  }
});

test("Entry marks the vaultable obstacle with two bands", () => {
  const engine = new NullEngine();
  try {
    const [entry] = createFacility();
    const { scene } = createScene(engine, entry);
    const rail = entry.obstacles.find(block => block.vaultable)!;
    const bands = scene.meshes.filter(mesh => mesh.name === "vault-band");
    expect(bands).toHaveLength(2);
    for (const band of bands) {
      expect(band.position.z).toBeCloseTo(rail.z);
      expect(Math.abs(band.position.x - rail.x)).toBeLessThan(rail.width / 2);
    }
  } finally {
    engine.dispose();
  }
});

test.for(rotations)("camera frames all room previews at %i°", (rotation, { onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  for (const id of ["entry", "combat", "final"]) {
    const [room] = createFacility(id, rotation);
    const { scene } = createScene(engine, room);
    scene.render();
    for (const mesh of scene.meshes) {
      for (const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld) {
        if (mesh.name === "strip-panel") {
          const sideways = rotation === 90 || rotation === 270;
          const face = (sideways ? room.width : room.depth) / 2 - room.wallThickness;
          expect(Math.abs(sideways ? corner.x : corner.z)).toBeLessThan(face);
          expect(corner.y).toBeLessThan(room.wallHeight);
        }
        const clip = Vector3.TransformCoordinates(corner, scene.getTransformMatrix());
        expect(Math.max(Math.abs(clip.x), Math.abs(clip.y), Math.abs(clip.z))).toBeLessThan(1);
      }
    }
    scene.dispose();
  }
});

test("quarter turn keeps the lamp on its authored wall and rotates extraction arrows", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine, createFacility("entry", 90)[0]);
  scene.render();
  const lamp = scene.getMeshByName("strip-housing")!;
  expect(lamp.position.x).toBeCloseTo(-6.6);
  expect(lamp.position.z).toBeCloseTo(-3.2);
  expect(lamp.getBoundingInfo().boundingBox.extendSizeWorld.z).toBeCloseTo(2.5);
  const final = createScene(engine, createFacility("final", 90)[0]).scene;
  const arrow = final.getMeshByName("extraction-chevron")!;
  expect(arrow.position.x).toBeCloseTo(0.3);
  expect(arrow.position.z).toBeCloseTo(8.65);
  expect(arrow.rotation.y).toBeCloseTo(-3 * Math.PI / 4);
});

test("generated junctions use the Combat lighting preset without covering the third opening", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const room = instantiateRoom(junction, undefined, 90);
  room.lightingPreset = "combat";
  const door = room.sockets.find(s => s.id === "north")!;
  door.open = true;
  const { scene } = createScene(engine, room);
  scene.render();
  expect(scene.getLightByName("pool-junction")?.diffuse.asArray()).toEqual([1, 0.81, 0.56]);
  const fixture = scene.getMeshByName("strip-housing")!.getBoundingInfo().boundingBox;
  expect(fixture.maximumWorld.z).toBeLessThan(door.z - door.width / 2);
});

test("damage pulses the border and flinches the torso without moving the player or boots", () => {
  const engine = new NullEngine();
  try {
    const { scene, camera, flashlightSurfaces } = createScene(engine);
    const player = createPlayer({ x: 1, z: 2 });
    const view = createPlayerView(camera, player, flashlightSurfaces);
    const spine = scene.getTransformNodeByName("robot-spine")!;
    const boot = scene.getTransformNodeByName("robot-boot")!;
    const position = view.position.clone();
    const planted = boot.position.clone();
    function frame(seconds: number, hit = false) {
      view.update(player.position, player.position, 1, seconds, hit);
      scene.render();
    }
    expect(view.hurtGlow).toBe(false);
    frame(.016, true);
    frame(.045);
    expect(view.hurtGlow).toBe(true);
    expect(spine.rotation.z).toBeGreaterThan(.1);
    expect(view.position.equals(position)).toBe(true);
    expect(boot.position.equalsWithEpsilon(planted)).toBe(true);
    frame(.3);
    expect(view.hurtGlow).toBe(false);
    expect(spine.rotation.z).toBeCloseTo(0);
    frame(.016, true);
    view.reset(player);
    expect(view.hurtGlow).toBe(false);
    expect(spine.rotation.z).toBeCloseTo(0);
  } finally {
    engine.dispose();
  }
});

test("the wall-masked player shader runs only near an intervening wall", () => {
  const engine = new NullEngine();
  try {
    const room = { ...testRoom, sockets: [], obstacles: [] };
    const { scene, camera, flashlightSurfaces } = createScene(engine, room);
    const view = createPlayerView(camera, createPlayer({ x: 0, z: 0 }), flashlightSurfaces);
    const wall = scene.getMeshByName("wall-0")!;
    const armor = scene.getMeshByName("robot-shell") as Mesh;
    const normal = armor.material;
    const draw = vi.spyOn(armor, "renderWithRenderPassId");
    scene.render();
    expect(wall.getBoundingInfo().boundingBox.maximumWorld.y).toBeCloseTo(2.4);
    expect(wall.material!.stencil.enabled).toBe(true);
    expect(normal!.stencil.funcRef).toBe(0);
    expect(draw).not.toHaveBeenCalled();
    view.reset(createPlayer({ x: -8, z: 0 }));
    scene.render();
    expect(draw).not.toHaveBeenCalled();
    view.reset(createPlayer({ x: 8, z: 0 }));
    scene.render();
    expect(draw).toHaveBeenCalledTimes(1);
    const pass = draw.mock.calls[0][0]!;
    const shader = armor.getMaterialForRenderPass(pass)!;
    expect(shader.name).toBe("player-highlight");
    expect(shader.depthFunction).toBe(Constants.GREATER);
    expect(shader.disableDepthWrite).toBe(true);
    expect(shader.stencil.func).toBe(Constants.EQUAL);
    expect(shader.stencil.funcRef).toBe(wall.material!.stencil.funcRef);
    expect(armor.material).toBe(normal);
    expect(scene.getMeshByName("aim")!.getMaterialForRenderPass(pass)).toBeFalsy();
    view.reset(createPlayer({ x: 0, z: 0 }));
    scene.render();
    expect(draw).toHaveBeenCalledTimes(1);
  } finally {
    engine.dispose();
  }
});

test.for(rotations)("Entry supplies sit on counters and leave the vault clear at %i°", (rotation, { onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const [room] = createFacility("entry", rotation);
  const { scene } = createScene(engine, room);
  scene.render();
  const props = scene.meshes.filter(m => ["desk-supplies", "lab-glassware"].includes(m.name));
  expect(props.map(m => m.name)).toEqual(["lab-glassware", "desk-supplies"]);
  props.forEach((mesh, i) => {
    const block = room.obstacles[i];
    const bounds = mesh.getBoundingInfo().boundingBox;
    expect(mesh.isPickable).toBe(false);
    expect(bounds.minimumWorld.y).toBeCloseTo(block.height);
    expect(bounds.maximumWorld.y - block.height).toBeCloseTo((i === 0 ? .81 : .94) * .65);
    for (const point of bounds.vectorsWorld) {
      expect(Math.abs(point.x - block.x)).toBeLessThan(block.width / 2);
      expect(Math.abs(point.z - block.z)).toBeLessThan(block.depth / 2);
    }
  });
});

test("player shadow tracks interpolated jumps, cabinet landings, ramps and reset", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene, camera, flashlightSurfaces } = createScene(engine, createFacility()[0]);
  const player = createPlayer({ x: 0, z: 0 });
  const view = createPlayerView(camera, player, flashlightSurfaces);
  const shadow = scene.getMeshByName("player-shadow")!;
  const lift = shadow.position.y;
  expect(shadow.isPickable).toBe(false);
  view.update({ x: 1, y: 1, z: -2 }, { x: 3, y: 1.2, z: -2 }, .5, .016);
  expect(shadow.position.x).toBe(2);
  expect(shadow.position.y).toBeCloseTo(.92 + lift);
  expect(shadow.visibility).toBeLessThan(1);
  view.update(player.position, { x: 2, y: .92, z: -2 }, 1, .016);
  expect(shadow.visibility).toBeCloseTo(1);
  view.update(player.position, { x: 1, y: .4, z: 4 }, 1, .016);
  expect(shadow.position.y).toBeCloseTo(.375 + lift);
  expect(shadow.rotationQuaternion!.z).toBeGreaterThan(0);
  view.reset(player);
  expect(shadow.position.asArray()).toEqual([0, lift, 0]);
});

test("melee slash follows strike direction, height and reach, then fades", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const show = createMeleeView(scene);
    const slash = scene.getMeshByName("melee")!;
    expect(slash.isEnabled()).toBe(false);
    const strike = { position: { x: 3, y: 1, z: 2 }, aim: { x: 1, z: 0 }, range: 2, progress: 0 };
    show(strike);
    scene.render();
    expect(slash.isPickable).toBe(false);
    expect(slash.material!.getActiveTextures().length).toBeGreaterThan(0);
    const edge = Vector3.TransformCoordinates(Vector3.Forward(), slash.computeWorldMatrix(true));
    expect(edge.equalsWithEpsilon(new Vector3(5, 1.9, 2), .001)).toBe(true);
    expect(slash.material!.alpha).toBe(1);
    show({ ...strike, progress: .8 });
    expect(slash.material!.alpha).toBeCloseTo(.36);
    show();
    expect(slash.isEnabled()).toBe(false);
  } finally {
    engine.dispose();
  }
});

test("wall caps and upper trim each expose only one material at their outer plane", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const room = { ...testRoom, sockets: [] };
  const { scene } = createScene(engine, room);
  perimeter(room).forEach(({ width, depth, height }, index) => {
    const wall = scene.getMeshByName("wall-" + index)!;
    const positions = wall.getVerticesData("position")!;
    const normals = wall.getVerticesData("normal")!;
    const colors = wall.getVerticesData("color")!;
    const side = width > depth ? 2 : 0;
    const topColors = new Set<number>(), trimColors = new Set<number>();
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i + 1] + height / 2;
      const red = colors[i / 3 * 4];
      if (normals[i + 1] > .99 && y > height - .001) topColors.add(red);
      if (y > height * .93 && Math.abs(normals[i + side]) > .99 &&
          Math.abs(positions[i + side]) > Math.min(width, depth) / 2 - .001) trimColors.add(red);
    }
    expect(topColors.size).toBe(1);
    expect(trimColors.size).toBe(1);
  });
});

test("wall panels have recessed, outward-lit relief on both faces in either orientation", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const room = { ...testRoom, sockets: [] };
  const { scene } = createScene(engine, room);
  perimeter(room).forEach(({ width, depth }, index) => {
    const wall = scene.getMeshByName("wall-" + index)!;
    const positions = wall.getVerticesData("position")!;
    const normals = wall.getVerticesData("normal")!;
    const axis = width > depth ? 2 : 0;
    for (const side of [-1, 1]) {
      const levels = new Set<number>();
      for (let i = axis; i < positions.length; i += 3) {
        const distance = positions[i] * side / Math.min(width, depth);
        if (distance > .39 && distance < .45 && normals[i] * side > .5) levels.add(distance);
      }
      expect(levels.size).toBeGreaterThanOrEqual(3);
    }
  });
});
