import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { createPlayer } from "../game-core/player";
import { createPlayerView } from "./player";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test, vi } from "vitest";
import { createEnemies, rangedCrawler } from "../game-core/enemies";
import { testRoom } from "../game-core/room";
import { createEnemyView } from "./enemies";
import { createScene } from "./scene";

test("three Crawlers render, flash individually and release their meshes on death", () => {
  const engine = new NullEngine();
  try {
    const { scene, camera, flashlightSurfaces } = createScene(engine);
    const { beam } = createPlayerView(camera, createPlayer(testRoom.playerSpawn), flashlightSurfaces);
    const enemies = createEnemies(testRoom.enemySpawns);
    const sync = createEnemyView(scene, beam);
    const baseline = scene.meshes.length;
    sync(enemies.active, 0);
    scene.render();
    expect(scene.meshes.filter(m => !m.name.startsWith("spawn-"))).toHaveLength(baseline + 24);
    const [first] = enemies.active;
    const mesh = scene.getMeshByName("crawler-0")!;
    expect(mesh.receiveShadows).toBe(true);
    expect(beam.getShadowGenerator()!.getShadowMap()!.renderList).toContain(mesh);
    expect(mesh.position.x).toBe(first.position.x);
    expect(mesh.position.z).toBe(first.position.z);
    first.state = "Pursue";
    first.position.x += 2;
    sync(enemies.active, 1 / 60, 0.5);
    expect(mesh.position.x).toBeCloseTo(first.previous.x + 1);
    const shadow = scene.getMeshByName("enemy-shadow")!;
    expect(shadow.parent).toBe(mesh);
    expect(shadow.isPickable).toBe(false);
    expect(mesh.rotation.y).toBeCloseTo(Math.PI / 2);
    const a = scene.getMeshByName("legs-a")!;
    const b = scene.getMeshByName("legs-b")!;
    expect(a.position.y).toBeGreaterThan(0);
    expect(b.position.y).toBe(0);
    expect(a.position.z).toBeCloseTo(-b.position.z);
    const red = mesh.material as StandardMaterial;
    expect(red.diffuseTexture).toBeTruthy();
    expect(red.emissiveColor.r).toBeLessThan(0.05);
    expect(mesh.lightSources).toContain(beam);
    expect(beam.includedOnlyMeshes).toHaveLength(flashlightSurfaces.receivers.length + 21);
    enemies.damage(first, 25);
    sync(enemies.active, 1 / 60);
    expect(mesh.material?.name).toBe("crawler-hit");
    expect(mesh.visibility).toBe(1);
    expect(scene.getMeshByName("crawler-1")!.visibility).toBeLessThan(1);
    expect(mesh.position.y).toBe(0);
    expect(scene.getMeshByName("crawler-1")!.material).toBe(red);
    sync(enemies.active, 0.1);
    expect(mesh.material).toBe(red);
    for (const enemy of enemies.active) enemies.damage(enemy, 100);
    sync(enemies.active, 0);
    expect(mesh.isDisposed()).toBe(true);
    expect(beam.getShadowGenerator()!.getShadowMap()!.renderList).not.toContain(mesh);
    expect(beam.includedOnlyMeshes).toHaveLength(flashlightSurfaces.receivers.length);
    expect(scene.meshes.length).toBe(baseline);
  } finally {
    engine.dispose();
  }
});

test("swipe draws back, crosses the target at impact and follows through without swelling", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const enemies = createEnemies([{ x: 0, z: 0 }]);
    const [enemy] = enemies.active;
    const sync = createEnemyView(scene);
    sync(enemies.active, .7); // Measure the resting pose after emergence.
    const body = scene.getMeshByName("crawler-0")!;
    const claw = scene.getMeshByName("swipe-claw")!;
    const eyes = scene.getMeshByName("eyes")!;
    const skin = body.material;
    function pose(remaining: number) {
      enemy.attackRemaining = remaining;
      sync(enemies.active, 0);
      expect(body.material).toBe(skin);
      expect(body.useVertexColors).toBe(true);
      expect(body.scaling.asArray()).toEqual([1, 1, 1]);
      return Vector3.TransformCoordinates(new Vector3(.07, -.17, .96), claw.computeWorldMatrix(true));
    }
    const rest = pose(0);
    enemy.state = "AttackWindup";
    const raised = pose(.12);
    expect(eyes.material?.name).toBe("crawler-windup");
    expect(raised.y).toBeGreaterThan(rest.y);
    expect(raised.x).toBeGreaterThan(rest.x);
    enemy.state = "AttackRecovery";
    const impact = pose(enemy.definition.recoverySeconds);
    expect(eyes.material?.name).toBe("brood-eyes");
    expect(Math.abs(impact.x)).toBeLessThan(.05);
    expect(impact.z).toBeGreaterThan(1);
    expect(pose(.72).x).toBeLessThan(-.45);
    expect(pose(.1).equalsWithEpsilon(rest)).toBe(true);
  } finally {
    engine.dispose();
  }
});

test("stationary attackers face the rendered player after deployment and during strafing", () => {
  const engine = new NullEngine();
  try {
    const { scene, camera, flashlightSurfaces } = createScene(engine);
    const player = createPlayerView(camera, createPlayer({ x: 0, z: 8 }), flashlightSurfaces);
    const sync = createEnemyView(scene, player.beam, player.position);
    const enemies = createEnemies([{ x: -1, z: 0 }, { x: 0, z: 1 }]);
    player.reset(createPlayer({ x: 0, z: 0 }));
    for (const enemy of enemies.active) enemy.state = "AttackWindup";
    sync(enemies.active, 0);
    const west = scene.getMeshByName("crawler-0")!;
    const north = scene.getMeshByName("crawler-1")!;
    expect(west.position.y).toBe(0);
    expect(west.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(north.rotation.y).toBeCloseTo(Math.PI);

    player.update({ x: 0, z: 0 }, { x: 0, z: -2 }, .5, 1 / 60);
    sync(enemies.active, 1 / 60, .5);
    expect(west.position.y).toBe(0);
    expect(west.rotation.y).toBeCloseTo(3 * Math.PI / 4);
    for (const enemy of enemies.active) enemy.state = "AttackRecovery";
    player.update({ x: 0, z: -2 }, { x: -1, z: -1 }, 1, 1 / 60);
    sync(enemies.active, 1 / 60);
    expect(west.position.y).toBe(0);
    expect(west.rotation.y).toBeCloseTo(Math.PI);
    expect(north.rotation.y).toBeCloseTo(Math.atan2(-1, -2));
  } finally {
    engine.dispose();
  }
});

test("Spitter sacs fill and contract as the spout recoils independently of melee claws", () => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const enemies = createEnemies([{ x: 0, z: 0 }]);
    const [spitter] = enemies.spawnGroup([{ x: 2, z: 0 }], rangedCrawler);
    const sync = createEnemyView(scene);
    sync(enemies.active, 0);
    const body = scene.getMeshByName("crawler-1")!;
    const melee = scene.getMeshByName("crawler-0")!;
    const texture = (body.material as StandardMaterial).diffuseTexture;
    expect(texture).toBeTruthy();
    expect(texture).not.toBe((melee.material as StandardMaterial).diffuseTexture);
    expect(body.getChildMeshes().some(part => part.name === "swipe-claw")).toBe(false);
    const sac = scene.getMeshByName("left-sac")!;
    const mouth = scene.getMeshByName("spout")!;
    const rest = sac.scaling.y;
    spitter.state = "AttackWindup";
    spitter.attackRemaining = .01;
    sync(enemies.active, 0);
    expect(sac.scaling.y).toBeGreaterThan(rest);
    const extended = mouth.position.z;
    expect(mouth.position.y).toBe(rangedCrawler.projectile!.height);
    spitter.state = "AttackRecovery";
    spitter.attackRemaining = rangedCrawler.recoverySeconds;
    sync(enemies.active, 0);
    expect(mouth.position.z).toBeLessThan(extended);
    expect(sac.scaling.y).toBeLessThan(rest);
    spitter.attackRemaining -= .5;
    sync(enemies.active, 0);
    expect(sac.scaling.y).toBeCloseTo(rest);
    enemies.damage(spitter, 100);
    sync(enemies.active, 0);
    expect(sac.isDisposed()).toBe(true);
    expect(melee.isDisposed()).toBe(false);
  } finally {
    engine.dispose();
  }
});

test("both species materialize in place and clear the beam at 1.3 seconds", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine);
  const sync = createEnemyView(scene);
  const enemies = createEnemies([{ x: 1, z: 2 }]);
  enemies.spawnGroup([{ x: 4, z: 3 }], rangedCrawler);
  const original = structuredClone(enemies.active);
  expect(sync(enemies.active, 0)).toBe(2);
  const columns = scene.meshes.filter(m => m.name === "spawn-beam");
  expect(columns).toHaveLength(2);
  expect(columns[0].material).toBe(columns[1].material);
  expect(columns.every(m => !m.isPickable)).toBe(true);
  const bodies = [0, 1].map(i => scene.getMeshByName("crawler-" + i)!);
  for (const body of bodies) expect(body.visibility).toBe(0);
  expect(sync(enemies.active, .3)).toBe(0);
  scene.render();
  for (const body of bodies) {
    expect(body.position.y).toBe(0);
    expect(body.visibility).toBeCloseTo(.3 / .68);
    expect(body.getChildMeshes().every(part => part.visibility === body.visibility)).toBe(true);
    expect(body.material?.pluginManager?.getPlugin("ArrivalMask")).toBeTruthy();
  }
  sync(enemies.active, .4);
  for (const body of bodies) expect(body.visibility).toBe(1);
  sync(enemies.active, .59);
  expect(columns.every(column => !column.isDisposed())).toBe(true);
  sync(enemies.active, .02);
  expect(columns.every(column => column.isDisposed())).toBe(true);
  sync(enemies.active, .1);
  expect(scene.getMeshByName("spawn-beam")).toBeNull();
  expect(enemies.active).toEqual(original);
  enemies.spawnGroup([{ x: 0, z: 1 }]);
  expect(sync(enemies.active, .01)).toBe(1);
  expect(scene.getMeshByName("spawn-beam")).toBeTruthy();
  sync.reset();
  expect(scene.meshes.some(m => m.name.startsWith("spawn-"))).toBe(false);
});

test("enemy shadows follow the beam and toggle independently of walls and gates", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene, camera, flashlightSurfaces, updateBarriers } = createScene(engine);
  const player = createPlayerView(camera, createPlayer({ x: 0, z: 0 }), flashlightSurfaces);
  player.face({ x: 0, z: 1 });
  const sync = createEnemyView(scene, player.beam, player.position);
  const map = player.beam.getShadowGenerator()!.getShadowMap()!;
  const select = vi.fn(map.getCustomRenderList!);
  map.getCustomRenderList = select;
  const environment = [...map.renderList!];
  const enemies = createEnemies([{ x: 0, z: 3 }, { x: 0, z: -3 }, { x: 0, z: 15 }], rangedCrawler);
  sync.setShadows(false);
  sync(enemies.active, 0);
  expect([...map.renderList!]).toEqual(environment);
  updateBarriers([{ x: 0, z: 5, height: 2, width: 2, depth: .2 }]);
  sync.setShadows(true);
  sync.setShadows(true);
  updateBarriers();
  sync(enemies.active, 1.4);
  scene.render();
  expect(map.renderList).toHaveLength(environment.length + 21);
  const visible = select.mock.results.at(-1)?.value;
  expect(visible).toContain(scene.getMeshByName("crawler-0"));
  expect(visible).not.toContain(scene.getMeshByName("crawler-1"));
  expect(visible).not.toContain(scene.getMeshByName("crawler-2"));
  expect(map.renderList).not.toContain(scene.getMeshByName("enemy-shadow"));
  sync.setShadows(false);
  expect([...map.renderList!]).toEqual(environment);
  expect(scene.getMeshByName("crawler-0")!.receiveShadows).toBe(true);
  sync.setShadows(true);
  sync.reset();
  expect([...map.renderList!]).toEqual(environment);
});

test.each([false, true])("attack anticipation fades each enemy to white independently (ranged %s)", ranged => {
  const engine = new NullEngine();
  try {
    const { scene } = createScene(engine);
    const enemies = createEnemies([{ x: 0, z: 0 }, { x: 2, z: 0 }], ranged ? rangedCrawler : undefined);
    const [enemy] = enemies.active;
    const sync = createEnemyView(scene);
    sync(enemies.active, 1.5);
    const body = scene.getMeshByName("crawler-0") as Mesh;
    const eyes = scene.getMeshByName("eyes") as Mesh;
    const other = scene.getMeshByName("crawler-1") as Mesh;
    enemy.state = "AttackWindup";
    function pose(remaining: number) {
      enemy.attackRemaining = remaining;
      sync(enemies.active, 0);
      scene.render();
    }
    pose(enemy.definition.windupSeconds);
    expect(body.renderOverlay).toBe(false);
    const duration = ranged ? .5 : .4;
    pose(duration / 2);
    expect(body.renderOverlay).toBe(true);
    expect(body.overlayColor.asArray()).toEqual([1, 1, 1]);
    const halfway = body.overlayAlpha;
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(.15);
    expect(eyes.overlayAlpha).toBe(halfway);
    pose(duration / 4);
    expect(body.overlayAlpha).toBeGreaterThan(halfway * 2);
    expect(body.overlayAlpha).toBeLessThan(.45);
    expect(other.renderOverlay).toBe(false);
    pose(1 / 60);
    expect(body.overlayAlpha).toBe(.9);
    pose(0);
    expect(body.overlayAlpha).toBe(.9);
    enemy.state = "AttackRecovery";
    pose(enemy.definition.recoverySeconds);
    expect(body.renderOverlay).toBe(false);
    expect(body.overlayAlpha).toBe(0);
  } finally {
    engine.dispose();
  }
});

test("only the attacking Crawler trails a small slash from the swipe claw", ({ onTestFinished }) => {
  const engine = new NullEngine();
  onTestFinished(() => engine.dispose());
  const { scene } = createScene(engine);
  const enemies = createEnemies([{ x: 0, z: 0 }]);
  const [crawler] = enemies.active;
  const [spitter] = enemies.spawnGroup([{ x: 2, z: 0 }], rangedCrawler);
  const sync = createEnemyView(scene);
  crawler.state = spitter.state = "AttackWindup";
  crawler.attackRemaining = .2;
  spitter.attackRemaining = .03;
  sync(enemies.active, 0);
  expect(scene.getMeshByName("crawler-whoosh")).toBeNull();
  crawler.attackRemaining = .03;
  sync(enemies.active, 0);
  const slash = scene.getMeshByName("crawler-whoosh")!;
  expect(slash.parent).toBe(scene.getMeshByName("swipe-claw"));
  expect(slash.isPickable).toBe(false);
  expect(slash.visibility).toBeCloseTo(.5);
  crawler.state = "AttackRecovery";
  crawler.attackRemaining = crawler.definition.recoverySeconds;
  sync(enemies.active, 0);
  expect(slash.visibility).toBe(1);
  expect(slash.getBoundingInfo().boundingBox.extendSize.x).toBe(1);
  crawler.attackRemaining -= .12;
  sync(enemies.active, 0);
  expect(slash.isEnabled()).toBe(false);
  sync.reset();
  expect(slash.isDisposed()).toBe(true);
});
