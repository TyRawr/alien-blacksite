/// <reference types="vite/client" />
import { createPickupView } from "./renderer/pickups";
import { Engine } from "@babylonjs/core/Engines/engine";
import { createHud } from "./hud";
import { createEncounter, type FloorCarry } from "./game-core/encounter";
import { aimAt } from "./game-core/player";
import { generateFloor, previewExpedition, type ExpeditionFloor } from "./expedition";
import { createFacility } from "./game-core/facility";
import { bindMovement, bindPointer } from "./input";
import { projectPointer } from "./renderer/aim";
import { createEnemyView } from "./renderer/enemies";
import { createMeleeView, createPlayerView } from "./renderer/player";
import { createProjectileView } from "./renderer/projectiles";
import { createScene } from "./renderer/scene";

const initial: ExpeditionFloor = import.meta.env.DEV
  ? previewExpedition(window.location.search)
  : { rooms: createFacility(), notice: "" };
const seedLabel = document.querySelector<HTMLOutputElement>("#seed")!;
if (initial.notice) seedLabel.value = initial.notice;

const canvas = document.querySelector<HTMLCanvasElement>("#viewport")!;
const results = document.querySelector<HTMLDialogElement>("#results")!;
const restart = document.querySelector<HTMLButtonElement>("#restart")!;
const engine = new Engine(canvas, true);
function prepareFloor(floor: ExpeditionFloor, carry?: FloorCarry) {
  const [room, ...others] = floor.rooms;
  const encounter = createEncounter(room, showResults, others, undefined, undefined, carry);
  const previousScenes = new Set(engine.scenes);
  try {
    const world = createScene(engine, room, others);
    const { scene, camera, flashlightSurfaces } = world;
    const view = createPlayerView(camera, encounter.player, flashlightSurfaces);
    const runtime = {
      ...world, floor, encounter, view,
      updateHud: createHud(document, floor.rooms.find(r => r.extraction)?.rotation),
      updateMelee: createMeleeView(scene),
      updateEnemies: createEnemyView(scene, view.beam),
      updatePickups: createPickupView(scene),
      updateShots: createProjectileView(scene),
      updateEnemyShots: createProjectileView(scene, true),
    };
    scene.onDisposeObservable.addOnce(encounter.dispose);
    return runtime;
  } catch (error) {
    encounter.dispose();
    for (const scene of [...engine.scenes]) if (!previousScenes.has(scene)) scene.dispose();
    throw error;
  }
}

let active = prepareFloor(initial);
const movement = bindMovement(window, held => active.encounter.setSprint(held), interact);
const pointer = bindPointer(canvas);

function replaceFloor(next: typeof active) {
  movement.clear();
  pointer.reset();
  const previous = active;
  active = next;
  previous.scene.dispose();
  skipDelta = true;
  seedLabel.value = active.floor.notice;
  active.updateHud(active.encounter);
}

function interact() {
  const { encounter, floor } = active;
  if (encounter.extract()) return showResults();
  const carry = encounter.transitionState();
  if (!carry || floor.seed === undefined || floor.floorIndex === undefined) return;
  let next: typeof active;
  try {
    next = prepareFloor(generateFloor(floor.seed, floor.floorIndex + 1), carry);
  } catch (error) {
    console.error("Lift destination unavailable", floor.notice, error);
    seedLabel.value = floor.notice + " · Lift failed, press E to retry";
    skipDelta = true;
    return;
  }
  replaceFloor(next);
}

let skipDelta = false;
let focused = document.hasFocus();
function syncFocus() {
  const { encounter, updateHud } = active;
  const paused = document.hidden || !focused;
  encounter.setPaused(paused);
  updateHud(encounter);
  if (paused) {
    movement.clear();
    pointer.reset();
  }
  skipDelta = true;
}
window.addEventListener("blur", () => {
  focused = false;
  syncFocus();
});
window.addEventListener("focus", () => {
  focused = true;
  syncFocus();
});
document.addEventListener("visibilitychange", syncFocus);
if (!focused || document.hidden) syncFocus();

function showResults() {
  const { encounter, updateHud } = active;
  movement.clear();
  pointer.reset();
  updateHud(encounter);
  const victory = encounter.state === "Victorious";
  results.toggleAttribute("data-victory", victory);
  document.querySelector("#outcome")!.textContent = victory ? "Victory" : "Game over";
  for (const [key, value] of Object.entries(encounter.stats)) {
    document.querySelector("#" + key)!.textContent = key === "elapsed" || key === "sprintDuration"
      ? value.toFixed(1) + " s" : String(value);
  }
  results.showModal();
}

results.addEventListener("keydown", event => event.stopPropagation());
results.addEventListener("cancel", event => event.preventDefault());
restart.addEventListener("click", () => {
  if (active.floor !== initial) {
    replaceFloor(prepareFloor(initial));
    results.close();
    return;
  }
  const { encounter, view, updateHud } = active;
  if (initial.notice) seedLabel.value = initial.notice;
  encounter.reset();
  movement.clear();
  pointer.reset();
  view.reset(encounter.player);
  updateHud(encounter);
  results.close();
});

engine.runRenderLoop(() => {
  const { encounter, view, camera, scene, updateMelee, updateHud, updateShots,
    updateEnemyShots, updateBarriers, updateExtraction, updatePickups, updateEnemies } = active;
  if (encounter.state === "Playing") {
    const seconds = skipDelta ? 0 : Math.min(engine.getDeltaTime() / 1000, 0.1);
    skipDelta = false;
    const rect = canvas.getBoundingClientRect();
    const cursor = pointer.read();
    const player = encounter.player;
    const updateAim = () => {
      aimAt(player, projectPointer(camera, rect, cursor, player.lastGroundedY), view.position);
    };
    const alpha = encounter.advance(seconds, movement.input, () => {
      // Each firing tick sees its own support height, including a landing mid-frame.
      const fire = pointer.consumeFire();
      if (fire || encounter.windingUp) updateAim();
      return fire;
    }, movement.consumeReload, movement.consumeJump, movement.consumeMelee);
    view.update(encounter.previous, player.position, alpha, seconds);
    updateAim();
    view.face(player.aim);
    updateShots(encounter.shots, alpha);
    updateEnemyShots(encounter.enemyShots, alpha);
    updateBarriers(encounter.barriers);
    updateExtraction((encounter.transition ?? encounter.extraction)?.unlocked);
    updatePickups(encounter.pickups);
    updateEnemies(encounter.enemies, seconds, alpha);
    updateHud(encounter);
  }
  updateMelee(encounter.meleeArc);
  scene.render();
});
window.addEventListener("resize", () => engine.resize());
