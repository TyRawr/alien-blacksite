/// <reference types="vite/client" />
import { createPickupView } from "./renderer/pickups";
import { Engine } from "@babylonjs/core/Engines/engine";
import { createHud } from "./hud";
import { createEncounter } from "./game-core/encounter";
import { aimAt } from "./game-core/player";
import { createFacility } from "./game-core/facility";
import { bindMovement, bindPointer } from "./input";
import { projectPointer } from "./renderer/aim";
import { createEnemyView } from "./renderer/enemies";
import { createPlayerView } from "./renderer/player";
import { createProjectileView } from "./renderer/projectiles";
import { createScene } from "./renderer/scene";

const selection = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("room") : null;
const [room, ...others] = createFacility(selection);

const canvas = document.querySelector<HTMLCanvasElement>("#viewport")!;
const updateHud = createHud(document);
const results = document.querySelector<HTMLDialogElement>("#results")!;
const restart = document.querySelector<HTMLButtonElement>("#restart")!;
const engine = new Engine(canvas, true);
const { scene, camera, flashlightSurfaces, updateBarriers, updateExtraction } = createScene(engine, room, others);
const encounter = createEncounter(room, showResults, others);
scene.onDisposeObservable.addOnce(encounter.dispose);
const movement = bindMovement(window, encounter.setSprint, () => {
  if (encounter.extract()) showResults();
});
const pointer = bindPointer(canvas);
const view = createPlayerView(camera, encounter.player, flashlightSurfaces);
const updateEnemies = createEnemyView(scene, view.beam);
const updatePickups = createPickupView(scene);
const updateShots = createProjectileView(scene);

let skipDelta = false;
let focused = document.hasFocus();
function syncFocus() {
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
  encounter.reset();
  movement.clear();
  pointer.reset();
  view.reset(encounter.player);
  updateHud(encounter);
  results.close();
});

engine.runRenderLoop(() => {
  if (encounter.state === "Playing") {
    const seconds = skipDelta ? 0 : Math.min(engine.getDeltaTime() / 1000, 0.1);
    skipDelta = false;
    const rect = canvas.getBoundingClientRect();
    const cursor = pointer.read();
    const player = encounter.player;
    // Sample the latest pointer before any firing ticks, including the first click.
    aimAt(player, projectPointer(camera, rect, cursor), view.position);
    const alpha = encounter.advance(seconds, movement.input, pointer.consumeFire, movement.consumeReload);
    view.update(encounter.previous, player.position, alpha, seconds);
    aimAt(player, projectPointer(camera, rect, cursor), view.position);
    view.face(player.aim);
    updateShots(encounter.shots, alpha);
    updateBarriers(encounter.barriers);
    updateExtraction(encounter.extraction?.unlocked);
    updatePickups(encounter.pickups);
    updateEnemies(encounter.enemies, seconds, alpha);
    updateHud(encounter);
  }
  scene.render();
});
window.addEventListener("resize", () => engine.resize());
