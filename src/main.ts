import { createHitboxView } from "./renderer/hitboxes";
import { createFlameView } from "./renderer/flames";
/// <reference types="vite/client" />
import { createDamageNumbers } from "./renderer/damage-numbers";
import { bindSettings, defaults } from "./settings";
import { reloadCursor } from "./reload-cursor";
import explorationTrack from "./audio/music/exploration/dark-sci-fi.mp3";
import { combatAudio } from "./combat-audio";
import { bindPreparation } from "./preparation-panel";
import { createMarket } from "./game-core/market";
import { cheatBackpack } from "./game-core/backpack";
import { bindMarket } from "./market-panel";
import { createGearView } from "./renderer/gear";
import { outcomeText } from "./resource-display";
import { createPickupView } from "./renderer/pickups";
import { Engine } from "@babylonjs/core/Engines/engine";
import { createHud } from "./hud";
import { createBackpackPanel } from "./backpack-panel";
import { createEncounter, type FloorCarry } from "./game-core/encounter";
import { aimAt } from "./game-core/player";
import { generateFloor, previewExpedition, type ExpeditionFloor } from "./expedition";
import { bindMovement, bindPointer } from "./input";
import { projectPointer } from "./renderer/aim";
import { createExplosionView } from "./renderer/explosions";
import { createEnemyView } from "./renderer/enemies";
import { createMeleeView, createPlayerView } from "./renderer/player";
import { createProjectileView } from "./renderer/projectiles";
import { createScene } from "./renderer/scene";

const initial = previewExpedition(window.location.search, import.meta.env.DEV);
const seedLabel = document.querySelector<HTMLOutputElement>("#seed")!;
if (initial.notice) seedLabel.value = initial.notice;

const canvas = document.querySelector<HTMLCanvasElement>("#viewport")!;
const damageNumbers = createDamageNumbers(document.querySelector<HTMLElement>("#damage-numbers")!);
const soundtrack = new Audio(explorationTrack);
soundtrack.loop = true;
const audio = combatAudio(canvas, soundtrack);
document.addEventListener("pointerdown", audio.unlock, { once: true, capture: true });
document.addEventListener("keydown", audio.unlock, { once: true, capture: true });
const settings = { ...defaults };
audio.mix(settings);
const results = document.querySelector<HTMLDialogElement>("#results")!;
const restart = document.querySelector<HTMLButtonElement>("#restart")!;
const hitboxes = new URLSearchParams(window.location.search).get("hitboxes") === "1";
const cheat = new URLSearchParams(window.location.search).get("cheat") === "1";
const market = createMarket(cheat ? cheatBackpack() : undefined);
market.preparation.deposit(market.bag.make("shotgun"));
market.preparation.deposit(market.bag.make("grenadeLauncher"));
market.preparation.deposit(market.bag.make("flamethrower"));
const marketDialog = document.querySelector<HTMLDialogElement>("#market")!;
const openMarket = bindMarket(marketDialog, market);
const preparation = document.querySelector<HTMLDialogElement>("#preparation")!;
const openPreparation = bindPreparation(preparation, market, results);
document.querySelector("#trade")!.addEventListener("click", openMarket);
document.querySelector("#prep-market")!.addEventListener("click", openMarket);
marketDialog.addEventListener("close", () => {
  if (preparation.open) openPreparation();
});
document.querySelector("#prepare")!.addEventListener("click", openPreparation);
const engine = new Engine(canvas, true, { stencil: true });
function prepareFloor(floor: ExpeditionFloor, carry?: FloorCarry) {
  const [room, ...others] = floor.rooms;
  const encounter = createEncounter(room, showResults, others, undefined, undefined, carry, floor, market);
  const previousScenes = new Set(engine.scenes);
  try {
    const world = createScene(engine, room, others);
    const { scene, camera, flashlightSurfaces } = world;
    camera.setZoom(settings.zoom);
    const view = createPlayerView(camera, encounter.player, flashlightSurfaces, () => encounter.energy.active);
    const updateEnemies = createEnemyView(scene, view.beam, view.position);
    updateEnemies.setShadows(settings.enemyShadows);
    const runtime = {
      ...world, floor, encounter, view,
      updateHud: createHud(document, floor.rooms.find(r => r.extraction)?.rotation),
      updateMelee: createMeleeView(scene),
      updateHitboxes: hitboxes ? createHitboxView(scene, floor.rooms, encounter.player.radius) : undefined,
      updateEnemies,
      updatePickups: createPickupView(scene),
      updateGear: createGearView(scene),
      explosions: createExplosionView(scene),
      updateFlames: createFlameView(scene),
      updateShots: createProjectileView(scene),
      updateEnemyShots: createProjectileView(scene, true),
    };
    runtime.updateHitboxes?.(encounter, view.position, 1);
    scene.onDisposeObservable.addOnce(encounter.dispose);
    return runtime;
  } catch (error) {
    encounter.dispose();
    for (const scene of [...engine.scenes]) if (!previousScenes.has(scene)) scene.dispose();
    throw error;
  }
}

let active = prepareFloor(initial);
bindSettings(settings, audio, () => {
  active.camera.setZoom(settings.zoom);
  active.updateEnemies.setShadows(settings.enemyShadows);
});
const movement = bindMovement(window, held => active.encounter.setDash(held), interact, menuKey,
  () => active.encounter.gear.release());
const pointer = bindPointer(canvas);

function replaceFloor(next: typeof active) {
  audio.flame(0);
  damageNumbers.reset();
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
  if (!carry) {
    const cursor = projectPointer(active.camera, canvas.getBoundingClientRect(), pointer.read());
    encounter.gear.press(encounter.gearTarget(cursor));
    return;
  }
  if (floor.seed === undefined || floor.floorIndex === undefined) return;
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
let menuOpen = false;
let panel: ReturnType<typeof createBackpackPanel> | undefined;
function closeMenu() {
  menuOpen = false;
  movement.clear();
  pointer.reset();
  syncFocus();
}
function menuKey(event: KeyboardEvent) {
  if (event.code.startsWith("Arrow") && active.encounter.state !== "Playing" && !menuOpen) return true;
  if (menuOpen) {
    panel!.key(event);
    return true;
  }
  if (active.encounter.state !== "Playing" || event.altKey || event.ctrlKey || event.metaKey ||
    (event.code !== "Tab" && event.code !== "Escape")) return false;
  event.preventDefault();
  if (!event.repeat) {
    panel ??= createBackpackPanel(closeMenu, active.encounter.loadout.bag, loc => active.encounter.dropItem(loc),
      () => active.encounter.resources);
    menuOpen = true;
    syncFocus();
    panel.open(event.code === "Escape");
  }
  return true;
}
let focused = document.hasFocus();
function syncFocus() {
  const { encounter, updateHud } = active;
  const paused = preparation.open || menuOpen || document.hidden || !focused;
  encounter.setPaused(paused);
  updateHud(encounter);
  if (paused) {
    audio.flame(0);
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
  audio.music("menu");
  const { encounter, updateHud } = active;
  movement.clear();
  pointer.reset();
  updateHud(encounter);
  const victory = encounter.state === "Victorious";
  results.toggleAttribute("data-victory", victory);
  document.querySelector("#outcome")!.textContent = victory ? "Victory" : "Game over";
  for (const [key, value] of Object.entries(encounter.stats)) {
    document.querySelector("#" + key)!.textContent = key === "elapsed"
      ? value.toFixed(1) + " s" : String(value);
  }
  document.querySelector("#earnings")!.textContent =
    outcomeText(encounter.outcome!, encounter.resources.secured);
  results.showModal();
}

results.addEventListener("keydown", event => event.stopPropagation());
results.addEventListener("cancel", event => event.preventDefault());
function deploy() {
  audio.unlock();
  preparation.close();
  panel?.dispose();
  panel = undefined;
  if (active.floor !== initial) {
    replaceFloor(prepareFloor(initial));
  } else {
    const { encounter, view } = active;
    if (initial.notice) seedLabel.value = initial.notice;
    encounter.reset();
    damageNumbers.reset();
    active.updateEnemies.reset();
    active.explosions.reset();
    active.updateFlames(encounter.flames, 0, 1);
    movement.clear();
    pointer.reset();
    view.reset(encounter.player);
    active.updateHitboxes?.(encounter, view.position, 1);
  }
  if (results.open) results.close();
  audio.music("raid");
  syncFocus();
}
restart.addEventListener("click", deploy);
document.querySelector("#deploy")!.addEventListener("click", deploy);
openPreparation();
audio.music("menu");
syncFocus();

const fps = document.querySelector<HTMLOutputElement>("#fps")!;
let nextFpsUpdate = 0;
engine.runRenderLoop(() => {
  const now = performance.now();
  if (now >= nextFpsUpdate) {
    fps.value = Math.round(engine.getFps()) + " FPS";
    nextFpsUpdate = now + 500;
  }
  const { encounter, view, camera, scene, updateMelee, updateHud, updateShots,
    updateEnemyShots, updateBarriers, updateExtraction, updatePickups, updateEnemies } = active;
  let seconds = 0, alpha = 1;
  if (encounter.state === "Playing") {
    seconds = skipDelta ? 0 : Math.min(engine.getDeltaTime() / 1000, 0.1);
    skipDelta = false;
    const rect = canvas.getBoundingClientRect();
    const cursor = pointer.read();
    const player = encounter.player;
    const updateAim = (firingTick = false) => {
      const ranged = encounter.loadout.ranged && !encounter.windingUp;
      if (!ranged) {
        aimAt(player, projectPointer(camera, rect, cursor, player.lastGroundedY), view.position);
        return;
      }
      // Trace the cursor through the playable elevations, ignoring the player and effects.
      const top = projectPointer(camera, rect, cursor, 8);
      const floor = projectPointer(camera, rect, cursor);
      const target = top && floor && encounter.targetUnderPointer(top, floor);
      aimAt(player, target, firingTick ? player.position : view.position);
      view.aimWeapon(target);
      if (firingTick) {
        player.shotTarget = target;
        view.setEquipment(encounter.loadout.bag.equipped, encounter.loadout.selected);
        player.shotOrigin = view.weaponTip(player.aim);
      }
    };
    const { surface, enemy } = encounter.impacts;
    const dashesBefore = encounter.dashes;
    const risingBefore = player.verticalSpeed > 0;
    const damageBefore = encounter.damageTaken;
    const reloadBefore = encounter.ammo.reloadRemaining;
    const { pistol, rifle } = encounter.laserShots;
    const launchesBefore = encounter.launches;
    const blastsBefore = encounter.shotgunShots;
    alpha = encounter.advance(seconds, movement.input, () => {
      // Each firing tick sees its own launch height, including a landing mid-frame.
      const fire = pointer.consumeFire();
      if (fire || encounter.windingUp) updateAim(true);
      return fire;
    }, movement.consumeReload, movement.consumeJump, movement.consumeMelee, () => {
      const key = movement.consumeSelection();
      const wheel = pointer.consumeCycle();
      return key ?? wheel;
    });
    const remaining = encounter.ammo.reloadRemaining;
    if (remaining > 0 && encounter.state === "Playing") {
      const gun = encounter.weapon.flame ? "flamethrower" : encounter.weapon.explosion ? "launcher" : encounter.weapon.spread ? "shotgun" : encounter.weapon.pistol ? "pistol" : "rifle";
      const seat = encounter.weapon.reloadSeconds * .25;
      if (!reloadBefore) audio.reload(gun, "release");
      if (reloadBefore > seat && remaining <= seat) audio.reload(gun, "seat");
    }
    if (encounter.dashes !== dashesBefore || (!risingBefore && player.verticalSpeed > 0)) audio.jetpack();
    if (encounter.launches !== launchesBefore) audio.launch();
    encounter.bursts.forEach(() => audio.detonate());
    active.explosions.update(encounter.bursts, seconds, settings.reduced);
    if (encounter.shotgunShots !== blastsBefore) audio.shotgunBlast();
    if (encounter.laserShots.pistol !== pistol) audio.laser("pistol");
    if (encounter.laserShots.rifle !== rifle) audio.laser("rifle");
    if (encounter.impacts.surface !== surface) audio.impact("surface");
    if (encounter.impacts.enemy !== enemy) audio.impact("enemy");
    encounter.deathSounds.forEach(audio.enemyDeath);
    if (encounter.meleeSwing) audio.meleeSwing();
    if (encounter.meleeHit) audio.impact("melee");
    if (encounter.spitterAttacked) audio.spitterAttack();
    if (encounter.crawlerAttacked) audio.crawlerAttack();
    const hit = encounter.damageTaken > damageBefore;
    if (hit) audio.hurt();
    view.update(encounter.previous, player.position, alpha, seconds, hit, settings.follow);
    updateAim();
    view.face(player.aim);
    const jet = encounter.flames.jet;
    const nozzle = jet && !jet.release && encounter.weapon.flame ? view.weaponTip(player.aim) : undefined;
    active.updateFlames(encounter.flames, seconds, alpha, nozzle);
    updateShots(encounter.shots, alpha, encounter.impact);
    updateEnemyShots(encounter.enemyShots, alpha);
    updateBarriers(encounter.barriers);
    active.updateSecrets(player.position, encounter.currentRoom);
    updateExtraction((encounter.transition ?? encounter.extraction)?.unlocked);
    updatePickups(encounter.pickups);
    const target = encounter.gearTarget(projectPointer(camera, rect, cursor));
    active.updateGear(encounter.gear.active, player.position, target, movement.highlighting);
    const arrivals = updateEnemies(encounter.enemies, seconds, alpha, encounter.solids, encounter.flames.burning);
    if (arrivals) audio.teleport();
    active.updateHitboxes?.(encounter, view.position, alpha, seconds);
    updateHud(encounter, target, movement.highlighting);
  }
  const stream = encounter.state === "Playing" ? encounter.flames.jet : undefined;
  audio.flame(stream ? (.35 + .65 * stream.pressure) * (1 - stream.release) ** 2 : 0);
  view.setEquipment(encounter.loadout.bag.equipped, encounter.loadout.selected,
    encounter.windingUp ? "windup" : encounter.meleeArc ? "strike" : undefined);
  canvas.toggleAttribute("data-playing", encounter.state === "Playing");
  canvas.toggleAttribute("data-hurt", encounter.state === "Playing" && view.hurtGlow);
  const reloading = encounter.state === "Playing" && encounter.ammo.reloadRemaining > 0;
  canvas.style.cursor = reloading
    ? reloadCursor(settings.size, 1 - encounter.ammo.reloadRemaining / encounter.weapon.reloadSeconds)
    : "";
  updateMelee(encounter.meleeArc);
  scene.render();
  if (encounter.state === "Playing") {
    damageNumbers.update(encounter.damageEvents, seconds, alpha, scene.getTransformMatrix());
  } else damageNumbers.reset();
});
window.addEventListener("resize", () => engine.resize());
