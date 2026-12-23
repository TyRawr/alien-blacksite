import { finishDeck, panelDeck } from "./deck";
import { floorTrails, hideSecretRooms } from "./trails";
import { furnish } from "./laboratory";
import { markWall } from "./player-highlight";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { Scene } from "@babylonjs/core/scene";
import { rotate, rampVertices, perimeter, testRoom, type Room, type Block } from "../game-core/room";
import { addAtmosphere } from "./atmosphere";
import { createIsometricCamera } from "./camera";

// World-space lighting stays fixed as the camera crosses room boundaries.
function lightFacility(scene: Scene) {
  const fill = new HemisphericLight("facility-fill", Vector3.Up(), scene);
  fill.diffuse = new Color3(0.58, 0.77, 1);
  fill.groundColor = new Color3(0.32, 0.42, 0.56);
  fill.intensity = 0.15;
  fill.specular = Color3.Black();

  // Light the two camera-facing sides (+X and -Z) at different angles.
  const key = new DirectionalLight("facility-key", new Vector3(-0.78, -1, 0.18).normalize(), scene);
  key.diffuse = new Color3(0.78, 0.91, 1);
  key.intensity = 0.43;
  key.specular = new Color3(0.18, 0.22, 0.26);
}

export function createScene(engine: AbstractEngine, room: Room = testRoom, others: readonly Room[] = []) {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.014, 0.025, 0.042, 1);

  // Leave space for raised walls and keep the near corner beyond the near plane.
  const rooms = [room, ...others];
  const viewSize = Math.max(...rooms.map(r => Math.max(r.width, r.depth))) + 4;
  const zoom = 1.1;
  // Center room previews vertically. The player view takes over the target in gameplay.
  const center = new Vector3(room.origin.x, room.wallHeight / 2, room.origin.z);
  const camera = createIsometricCamera(scene, center, viewSize, viewSize / zoom);
  lightFacility(scene);

  const receivers: Mesh[] = [];
  const casters: Mesh[] = [];
  const floor = new StandardMaterial("floor", scene);
  const { main, branches } = floorTrails(rooms);
  finishDeck(floor);
  for (const r of rooms) {
    const ground = CreateGround("ground", { width: r.width, height: r.depth }, scene);
    ground.position.set(r.origin.x, 0, r.origin.z);
    ground.material = floor;
    panelDeck(ground, r, main.get(r), branches.get(r));
    receivers.push(ground);
    addAtmosphere(r, ground);
  }

  const desks = new Set(rooms.flatMap(r => r.obstacles.filter((_, i) => i % 2 === 1)));
  function addBlocks(name: string, blocks: readonly Block[], color: Color3) {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor = color;
    if (name === "wall" || name === "gate") markWall(material);
    blocks.forEach(({ x, z, width, depth, height }, index) => {
      const id = `${name}-${index}`;
      const decorated = name === "wall" || name === "obstacle";
      const mesh = decorated ? new Mesh(id, scene) : CreateBox(id, { width, depth, height }, scene);
      mesh.position.set(x, height / 2, z);
      mesh.material = material;
      if (decorated) furnish(mesh, blocks[index], name === "wall", desks.has(blocks[index]));
      if (name !== "gate") receivers.push(mesh);
      casters.push(mesh);
    });
  }

  const surfaces = rooms.flatMap(r => r.surfaces ?? []);
  const steel = new Color3(0.34, 0.68, 0.75);
  addBlocks("platform", surfaces.filter(s => s.kind === "platform"), steel);
  addBlocks("step", surfaces.filter(s => s.kind === "step"), new Color3(0.51, 0.83, 0.87));
  for (const ramp of surfaces.filter(s => s.kind === "ramp")) {
    const mesh = new Mesh("ramp", scene);
    const data = new VertexData();
    data.positions = rampVertices(ramp);
    data.indices = [0,1,2, 3,5,4, 0,3,4, 0,4,1, 1,4,5, 1,5,2, 0,2,5, 0,5,3];
    data.normals = [];
    VertexData.ComputeNormals(data.positions, data.indices, data.normals);
    data.applyToMesh(mesh);
    mesh.convertToFlatShadedMesh();
    mesh.position.set(ramp.x, 0, ramp.z);
    const material = new StandardMaterial("ramp", scene);
    material.diffuseColor = steel;
    mesh.material = material;
    receivers.push(mesh);
    casters.push(mesh);
  }

  const walls = rooms.flatMap(perimeter);
  addBlocks("gate", walls.filter(b => b.gate), new Color3(0.12, 0.72, 0.88));
  addBlocks("wall", walls.filter(b => !b.gate), Color3.White());
  addBlocks("obstacle", rooms.flatMap(r => r.obstacles), Color3.White());
  const stripe = new StandardMaterial("vault-stripe", scene);
  stripe.emissiveColor = new Color3(1, 0.77, 0.12);
  for (const { x, z, width, depth, height } of rooms.flatMap(r => r.obstacles).filter(b => b.vaultable)) {
    const alongX = width > depth;
    for (const sign of [-1, 1]) {
      const band = CreateBox("vault-band", {
        width: alongX ? 0.14 : width + 0.012, depth: alongX ? depth + 0.012 : 0.14,
        height: height + 0.012,
      }, scene);
      band.position.set(x + (alongX ? sign * width / 3 : 0), height / 2,
        z + (alongX ? 0 : sign * depth / 3));
      band.material = stripe;
    }
  }
  const barrier = new StandardMaterial("lockdown", scene);
  markWall(barrier);
  barrier.disableLighting = true;
  barrier.emissiveColor = new Color3(1, 0.04, 0.12);
  let shown: readonly Block[] | undefined;
  let meshes: ReturnType<typeof CreateBox>[] = [];
  function updateBarriers(blocks?: readonly Block[]) {
    if (shown === blocks) return;
    shown = blocks;
    // Enemy parts can be interleaved with doors in the same shadow map.
    for (const mesh of meshes) {
      const index = casters.indexOf(mesh);
      if (index >= 0) casters.splice(index, 1);
      mesh.dispose();
    }
    meshes = (blocks ?? []).map(({ x, z, width, depth, height }) => {
      const mesh = CreateBox("lockdown", { width, depth, height }, scene);
      mesh.position.set(x, height / 2, z);
      mesh.material = barrier;
      casters.push(mesh);
      return mesh;
    });
  }
  const destination = rooms.find(r => r.extraction || r.transition);
  const pad = destination?.extraction ?? destination?.transition;
  const marker = destination?.transition ? "lift" : "extraction";
  const locked = new Color3(0.42, 0.5, 0.62);
  const ready = destination?.transition ? new Color3(0.15, 0.75, 1) : new Color3(0.16, 1, 0.67);
  const signal = new StandardMaterial(marker, scene);
  signal.disableLighting = true;
  signal.emissiveColor = locked;
  if (destination && pad) {
    const ring = CreateTorus(`${marker}-ring`, {
      diameter: pad.radius * 2, thickness: 0.12, tessellation: 64,
    }, scene);
    ring.position.set(pad.x, 0.07, pad.z);
    ring.material = signal;
    for (const offset of [-0.35, 0.35]) {
      for (const side of [-1, 1]) {
        const arm = CreateBox(`${marker}-chevron`, { width: 0.85, height: 0.05, depth: 0.18 }, scene);
        const delta = rotate({ x: offset, z: side * 0.3 }, destination.rotation);
        arm.position.set(pad.x + delta.x, 0.04, pad.z + delta.z);
        arm.rotation.y = side * Math.PI / 4 - destination.rotation * Math.PI / 180;
        arm.material = signal;
      }
    }
  }
  function updateExtraction(unlocked = false) {
    signal.emissiveColor = unlocked ? ready : locked;
  }
  return { updateSecrets: hideSecretRooms(scene, rooms), scene, camera, flashlightSurfaces: { receivers, casters }, updateBarriers, updateExtraction };
}
