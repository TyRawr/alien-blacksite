import { createSlash, slashMaterial } from "./slash";
import { halfArc } from "../game-core/melee";
import { tickSeconds } from "../game-core/time";
import "@babylonjs/core/Rendering/outlineRenderer";
import { createTeleports } from "./teleport";
import { contactShadow } from "./shadow";
import type { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { poseSpitter, spitterGeometry, spitterSkin } from "./spitter";
import { crawlerGeometry, crawlerSkin } from "./crawler";
import { createBloodView } from "./blood";
import type { Block, Point } from "../game-core/room";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { Enemy } from "../game-core/enemies";

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function createEnemyView(scene: Scene, beam?: SpotLight, playerPosition?: Point) {
  slashMaterial(scene, "crawler-whoosh");
  const blood = createBloodView(scene);
  const red = new StandardMaterial("crawler", scene);
  red.diffuseTexture = crawlerSkin(scene);
  const geometry = crawlerGeometry();
  const rangedGeometry = spitterGeometry();
  const membrane = new StandardMaterial("spitter", scene);
  membrane.diffuseTexture = spitterSkin(scene);
  membrane.specularColor = new Color3(.45, .62, .65);
  membrane.specularPower = 38;
  membrane.emissiveColor = new Color3(.012, .035, .045);
  const venom = new StandardMaterial("spitter-venom", scene);
  venom.disableLighting = true;
  venom.emissiveColor = new Color3(.18, 1, .76);
  const glow = new StandardMaterial("brood-eyes", scene);
  glow.disableLighting = true;
  glow.emissiveColor = new Color3(1, .23, .04);
  red.emissiveColor = new Color3(0.025, 0, 0.005);
  red.specularColor = new Color3(0.06, 0.04, 0.04);
  const windup = new StandardMaterial("crawler-windup", scene);
  windup.disableLighting = true;
  windup.emissiveColor = new Color3(1, 0.68, 0.02);
  const charge = new StandardMaterial("crawler-charge", scene);
  charge.disableLighting = true;
  charge.emissiveColor = new Color3(0.8, 0.14, 1);
  const flash = new StandardMaterial("crawler-hit", scene);
  flash.disableLighting = true;
  flash.emissiveColor = Color3.White();
  const teleport = createTeleports(scene, [red, membrane, glow, venom]);
  const views = new Map<Enemy, { swipe?: Mesh; spawn?: ReturnType<typeof teleport>; mesh: Mesh; parts: Mesh[]; time: number; stride: number; health: number; remaining: number }>();

  const casters = beam?.getShadowGenerator()?.getShadowMap()?.renderList;
  let shadows = true;
  function setShadows(enabled: boolean) {
    if (enabled === shadows) return;
    shadows = enabled;
    if (!casters) return;
    for (const { parts } of views.values()) {
      for (const part of parts) {
        if (enabled) casters.push(part);
        else {
          const index = casters.indexOf(part);
          if (index >= 0) casters.splice(index, 1);
        }
      }
    }
  }

  function sync(active: ReadonlySet<Enemy>, seconds: number, alpha = 1, solids: readonly Block[] = [],
    burning?: ReadonlyMap<Enemy, unknown>) {
    let arrivals = 0;
    for (const [enemy, view] of views) {
      if (!active.has(enemy)) {
        if (enemy.state === "Dead") blood.spray(enemy, playerPosition, solids);
        view.spawn?.dispose();
        view.mesh.dispose();
        views.delete(enemy);
      }
    }
    for (const enemy of active) {
      const ranged = enemy.definition.projectile;
      let view = views.get(enemy);
      if (!view) {
        arrivals++;
        const names = ranged
          ? ["", "spout", "eyes", "legs-a", "legs-b", "left-sac", "right-sac"]
          : ["", "mandible", "eyes", "legs-a", "legs-b", "guard-claw", "swipe-claw"];
        const parts = (ranged ? rangedGeometry : geometry).map((data, index) => {
          const part = new Mesh(names[index] || `crawler-${enemy.id}`, scene);
          data.applyToMesh(part);
          part.receiveShadows = !!beam;
          part.overlayColor = Color3.White();
          beam?.includedOnlyMeshes.push(part);
          // Babylon removes disposed parts from the light and shadow map.
          if (shadows) casters?.push(part);
          return part;
        });
        const [mesh] = parts;
        const shadow = contactShadow(scene, "enemy-shadow", enemy.definition.radius);
        shadow.parent = mesh;
        for (const part of parts.slice(1)) part.parent = mesh;
        view = { spawn: teleport(enemy, parts, shadow), mesh, parts, time: enemy.id * 1.7, stride: 0, health: enemy.definition.maxHealth, remaining: 0 };
        views.set(enemy, view);
      }
      const { position, previous } = enemy;
      view.mesh.position.x = previous.x + (position.x - previous.x) * alpha;
      view.mesh.position.z = previous.z + (position.z - previous.z) * alpha;
      // Burning bodies already have a continuous hit effect. Avoid a 10 Hz white flash.
      const hit = enemy.health < view.health && !burning?.has(enemy);
      if (hit) blood.spray(enemy, playerPosition, solids);
      view.remaining = hit ? 0.065 : Math.max(0, view.remaining - seconds);
      view.health = enemy.health;
      const windingUp = enemy.state === "AttackWindup";
      const warning = ranged ? charge : windup;
      const progress = windingUp
        ? 1 - enemy.attackRemaining / Math.max(enemy.definition.windupSeconds, 1e-6)
        : 0;
      const [body, , eyes, left, right] = view.parts;
      body.position.y = position.y ?? 0;
      if (view.spawn?.update(seconds)) view.spawn = undefined;
      const dx = position.x - previous.x, dz = position.z - previous.z;
      const moving = enemy.state === "Pursue" && Math.hypot(dx, dz) > .00001;
      if (moving) body.rotation.y = Math.atan2(dx, dz);
      else if (playerPosition && enemy.state !== "Idle") {
        body.rotation.y = Math.atan2(playerPosition.x - body.position.x, playerPosition.z - body.position.z);
      }

      view.time += seconds;
      if (moving) view.stride += seconds * enemy.definition.speed * 7;
      const breath = Math.sin(view.time * 4);
      // Time zero is the simulation's hit check. Keep the blade moving through it.
      const recovering = enemy.state === "AttackRecovery";
      const t = recovering ? enemy.definition.recoverySeconds - enemy.attackRemaining
        : windingUp ? -enemy.attackRemaining : -1;
      if (ranged) {
        poseSpitter(view.parts, ranged.height, view.time, progress, recovering ? t : Infinity);
      } else {
        const [, jaw, , , , guard, claw] = view.parts;
        const draw = ease((t + .4) / .28);
        const cut = ease((t + .096) / .16);
        const settle = ease((t - .064) / .44);
        const coil = draw * (1 - cut);
        const follow = cut * (1 - settle);
        jaw.position.set(0, .55, .34);
        jaw.rotation.x = .12 + .09 * breath + coil * .76 - follow * .4;
        claw.position.set(.24, .75, .12);
        guard.position.set(-.24, .75, .12);
        claw.rotation.y = .24 + 1.08 * coil - 1.46 * follow;
        claw.rotation.x = .39 + .04 * breath - .95 * coil - .12 * follow;
        // The bright edge follows the hooked tip, with the streaks trailing to its right.
        if (t > -.06 && t < .1) {
          if (!view.swipe) {
            view.swipe = createSlash(scene, "crawler-whoosh");
            view.swipe.parent = claw;
            view.swipe.position.set(.07, -.13, 0);
            view.swipe.rotation.y = halfArc - .1;
          }
          view.swipe.setEnabled(true);
          view.swipe.visibility = ease((t + .06) / .06) * (1 - ease(t / .1));
        } else view.swipe?.setEnabled(false);
        guard.rotation.y = -.24 - .33 * coil - 1.05 * follow;
        guard.rotation.x = .39 - .04 * breath + .14 * coil - .28 * follow;
      }
      for (const leg of [left, right]) {
        const phase = view.stride + (leg === left ? 0 : Math.PI);
        leg.position.z = moving ? .082 * Math.cos(phase) : 0;
        leg.position.y = moving ? .09 * Math.max(0, Math.sin(phase)) : 0;
      }
      const signal = windingUp ? warning : ranged ? venom : glow;
      const skin = ranged ? membrane : red;
      // Recovery starts at zero, so peak on the last visible windup tick.
      const fadeSeconds = Math.min(.5, enemy.definition.windupSeconds);
      const fade = windingUp && fadeSeconds > 0
        ? Math.max(0, Math.min(1, (fadeSeconds - enemy.attackRemaining) / Math.max(tickSeconds, fadeSeconds - tickSeconds)))
        : 0;
      const anticipation = .9 * ((2 ** (6 * fade) - 1) / 63);
      for (const part of view.parts) {
        part.overlayAlpha = anticipation;
        part.renderOverlay = anticipation > 0 && view.remaining === 0;
        part.useVertexColors = view.remaining === 0 && part !== eyes;
        part.material = view.remaining > 0 ? flash : part === eyes ? signal : skin;
      }
    }
    blood.update(seconds);
    return arrivals;
  }
  function reset() {
    for (const view of views.values()) {
      view.spawn?.dispose();
      view.mesh.dispose();
    }
    views.clear();
    blood.reset();
  }
  return Object.assign(sync, { reset, setShadows });
}
