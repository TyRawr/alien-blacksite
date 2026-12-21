import { generateFloor } from "../expedition";
import { createEncounter } from "../game-core/encounter";
import { createMarket } from "../game-core/market";
import { createFacility } from "../game-core/facility";
import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { expect, test, vi } from "vitest";
import { aimAt, createPlayer } from "../game-core/player";
import { testRoom } from "../game-core/room";
import { projectPointer } from "./aim";
import { createPlayerView } from "./player";
import { createScene } from "./scene";

test.for([0, 0.25, 0.75])("rays and aim track the cursor at Y=%s through camera motion and resize", planeY => {
  const engine = new NullEngine();
  try {
    const { camera, scene, flashlightSurfaces } = createScene(engine);
    const player = createPlayer(testRoom.playerSpawn);
    const view = createPlayerView(camera, player, flashlightSurfaces);
    const beam = scene.getLightByName("flashlight") as SpotLight;
    const arrow = scene.getMeshByName("aim")!;
    expect(arrow.position.z).toBeCloseTo(0.775);
    const halfSize = arrow.getBoundingInfo().boundingBox.extendSize;
    expect(halfSize.x * 2).toBeCloseTo(0.1375, 5);
    expect(halfSize.y * 2).toBeCloseTo(0.275, 5);
    scene.render();
    for (const [width, height, zoom] of [[900, 500, 1], [300, 600, 1], [900, 500, .85], [300, 600, 1.2]]) {
      camera.setZoom(zoom);
      vi.spyOn(engine, "getRenderWidth").mockReturnValue(2 * width);
      vi.spyOn(engine, "getRenderHeight").mockReturnValue(2 * height);
      engine.onResizeObservable.notifyObservers(engine);
      const rect = { left: 30, top: 20, width, height };
      expect(projectPointer(camera, rect, { clientX: 29, clientY: 40 })).toBeUndefined();
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]) {
        view.update({ ...testRoom.playerSpawn, y: planeY }, { x: 1, z: 2, y: planeY }, 0.75, 1 / 60);
        const target = projectPointer(camera, rect, {
          clientX: rect.left + width * u, clientY: rect.top + height * v,
        }, planeY)!;
        aimAt(player, target, view.position);
        view.face(player.aim);
        scene.render();
        const projected = Vector3.TransformCoordinates(
          new Vector3(target.x, planeY, target.z), scene.getTransformMatrix(),
        );
        expect(projected.x).toBeCloseTo(2 * u - 1, 4);
        expect(projected.y).toBeCloseTo(1 - 2 * v, 4);
        const forward = Vector3.TransformNormal(Vector3.Up(), arrow.getWorldMatrix());
        beam.computeTransformedInformation();
        const direction = beam.transformedDirection.clone();
        expect(direction.y).toBeLessThan(0);
        direction.y = 0;
        expect(Vector3.Dot(forward, direction.normalize())).toBeCloseTo(1, 5);
        const delta = new Vector3(target.x - view.position.x, 0, target.z - view.position.z);
        expect(Vector3.Dot(forward, delta.normalize())).toBeCloseTo(1, 5);
      }
    }
  } finally {
    engine.dispose();
  }
});

test("one flashlight follows the displayed pose across rooms and resets without changing gameplay", () => {
  const engine = new NullEngine();
  try {
    const [entry, combat, final] = createFacility();
    const { scene, camera, flashlightSurfaces } = createScene(engine, entry, [combat, final]);
    const player = createPlayer(entry.playerSpawn);
    const initial = structuredClone(player);
    const view = createPlayerView(camera, player, flashlightSurfaces);
    const beam = scene.getLightByName("flashlight") as SpotLight;
    expect(beam).toBeInstanceOf(SpotLight);
    expect(beam.isEnabled()).toBe(true);
    expect(beam.intensity).toBeGreaterThan(0);
    for (const mesh of scene.meshes) {
      const surface = /^(ground$|wall-|obstacle-|platform-|step-|ramp$)/.test(mesh.name);
      expect(mesh.lightSources.includes(beam), mesh.name).toBe(surface);
    }

    function checkPose(x: number, z: number, dx: number, dz: number) {
      scene.render();
      beam.computeTransformedInformation();
      expect(beam.transformedPosition.x).toBeCloseTo(x);
      expect(beam.transformedPosition.z).toBeCloseTo(z);
      expect(beam.transformedPosition.y).toBeGreaterThan(0);
      const forward = beam.transformedDirection.clone();
      forward.y = 0;
      expect(forward.normalize().equalsWithEpsilon(new Vector3(dx, 0, dz).normalize())).toBe(true);
    }

    const spawn = entry.playerSpawn;
    for (const [x, z] of [[1, 0], [0, -1], [-1, 0], [0, 1], [1, 1]]) {
      view.face({ x: x / Math.hypot(x, z), z: z / Math.hypot(x, z) });
      checkPose(spawn.x, spawn.z, x, z);
    }
    for (const socket of [entry.sockets[0], combat.sockets[1]]) {
      view.update({ x: socket.x - 1, z: socket.z }, { x: socket.x + 1, z: socket.z }, 0.75, 1 / 60);
      checkPose(socket.x + 0.5, socket.z, 1, 1);
    }
    for (let i = 0; i < 3; i++) {
      view.reset(player);
      checkPose(spawn.x, spawn.z, initial.aim.x, initial.aim.z);
      expect(scene.lights.filter(light => light instanceof SpotLight)).toHaveLength(1);
    }
    expect(player).toEqual(initial);
  } finally {
    engine.dispose();
  }
});

test("a cursor shot from the held launcher lands across a lab bench", ({ onTestFinished }) => {
  const engine = new NullEngine();
  const room = { ...testRoom, playerSpawn: { x: -3, z: 0 }, enemySpawns: [], encounter: undefined,
    obstacles: [{ x: 0, z: 0, width: 2, depth: 4, height: .92, walkable: true }] };
  const market = createMarket();
  market.bag.equipped.set(0, market.bag.make("grenadeLauncher"));
  const game = createEncounter(room, () => {}, [], undefined, undefined, undefined, undefined, market);
  onTestFinished(() => { engine.dispose(); game.dispose(); });
  const { scene, camera, flashlightSurfaces } = createScene(engine, room);
  const { player } = game;
  const view = createPlayerView(camera, player, flashlightSurfaces);
  view.setEquipment(game.loadout.bag.equipped, 0);
  scene.render();
  const rect = { left: 0, top: 0, width: 800, height: 600 };
  const clip = Vector3.TransformCoordinates(new Vector3(3, 0, 0), scene.getTransformMatrix());
  const mouse = { clientX: (1 + clip.x) * 400, clientY: (1 - clip.y) * 300 };
  game.advance(1 / 60, { right: 0, up: 0 }, () => {
    const target = game.targetUnderPointer(projectPointer(camera, rect, mouse, 8)!, projectPointer(camera, rect, mouse)!);
    aimAt(player, target);
    view.aimWeapon(target);
    player.shotOrigin = view.weaponTip(player.aim);
    player.shotTarget = target;
    return true;
  });
  expect(player.shotOrigin!.y).toBeGreaterThan(1.3);
  expect([...game.shots][0].velocity.y).toBeGreaterThan(0);
  game.advance(.8, { right: 0, up: 0 }, () => false);
  expect(game.bursts).toHaveLength(1);
  const { point } = game.bursts[0];
  expect(point.x).toBeCloseTo(3, 3);
  expect(point.z).toBeCloseTo(0, 3);
  expect(point.y).toBeCloseTo(0, 3);
});

test("flashlight shadow casters follow aim and lockdown doors", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const bench = { x: 0, z: 3, width: 2, depth: 1, height: .92 };
  const room = { ...testRoom, obstacles: [bench, { ...bench, z: -3 }] };
  const { scene, camera, flashlightSurfaces, updateBarriers } = createScene(engine, room);
  const view = createPlayerView(camera, createPlayer({ x: 0, z: 0 }), flashlightSurfaces);
  const map = view.beam.getShadowGenerator()!.getShadowMap()!;
  expect(map.getSize().width).toBe(512);
  const front = scene.getMeshByName("obstacle-0")!;
  const back = scene.getMeshByName("obstacle-1")!;
  const select = vi.fn(map.getCustomRenderList!);
  map.getCustomRenderList = select;
  function casters(z: number) {
    view.face({ x: 0, z });
    scene.render();
    return select.mock.results.at(-1)?.value;
  }
  const doors = [{ ...bench, height: 2.4, z: 2 }];
  updateBarriers(doors);
  const barrier = scene.getMeshByName("lockdown")!;
  const forward = casters(1);
  expect(forward).toContain(front);
  expect(forward).not.toContain(back);
  expect(forward).toContain(barrier);
  updateBarriers();
  expect(casters(1)).not.toContain(barrier);
  expect(map.renderList).not.toContain(barrier);
  const reverse = casters(-1);
  expect(reverse).toContain(back);
  expect(reverse).not.toContain(front);
});

test("each generated floor supplies its own flashlight blockers and receivers", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  for (const index of [0, 1]) {
    const [entry, ...rooms] = generateFloor(42, index).rooms;
    const { scene, camera, flashlightSurfaces } = createScene(engine, entry, rooms);
    const { beam } = createPlayerView(camera, createPlayer(entry.playerSpawn), flashlightSurfaces);
    scene.render();
    const blockers = beam.getShadowGenerator()!.getShadowMap()!.renderList!;
    const environment = scene.meshes.filter(m => /^(wall-|gate-|obstacle-|platform-|step-|ramp$)/.test(m.name));
    expect(new Set(blockers)).toEqual(new Set(environment));
    expect(flashlightSurfaces.receivers.every(m => m.receiveShadows)).toBe(true);
    expect(scene.getMeshByName("ground")!.receiveShadows).toBe(true);
    scene.dispose();
  }
});
