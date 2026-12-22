import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import type { Scene } from "@babylonjs/core/scene";
import { swipe } from "../game-core/attacks";
import { tickSeconds } from "../game-core/time";
import type { Projectile } from "../game-core/projectiles";
import { roomSolids } from "../game-core/collision";
import type { createEncounter } from "../game-core/encounter";
import type { Enemy } from "../game-core/enemies";
import { halfArc } from "../game-core/melee";
import { playerHeight } from "../game-core/player";
import { rampVertices, type Block, type Room } from "../game-core/room";

function prism(a: Vector3[], b: Vector3[]) {
  return [[...a, a[0]], [...b, b[0]], ...a.map((p, i) => [p, b[i]])];
}

function blockLines({ x, z, width, depth, height }: Block) {
  const face = (y: number) => [-1, 1, 1, -1].map((side, i) =>
    new Vector3(x + side * width / 2, y, z + (i < 2 ? -1 : 1) * depth / 2));
  return prism(face(0), face(height));
}

function roomLines(room: Room) {
  const lines = roomSolids(room).flatMap(blockLines);
  for (const surface of room.surfaces ?? []) {
    if (surface.kind !== "ramp") lines.push(...blockLines(surface));
    else {
      const vertices = rampVertices(surface);
      const face = (offset: number) => [0, 3, 6].map(i =>
        Vector3.FromArray(vertices, offset + i).addInPlaceFromFloats(surface.x, 0, surface.z));
      lines.push(...prism(face(0), face(9)));
    }
  }
  return lines;
}

function circle(radius: number, y: number, angle = Math.PI) {
  return Array.from({ length: 33 }, (_, i) => {
    const t = angle * (i / 16 - 1);
    return new Vector3(radius * Math.sin(t), y, radius * Math.cos(t));
  });
}

function body(radius: number, height: number, capsule = false) {
  const h = height / 2 - (capsule ? radius : 0);
  const lines = [circle(radius, -h), circle(radius, h)];
  for (let i = 0; i < 32; i += 8) lines.push([lines[0][i], lines[1][i]]);
  if (capsule) {
    for (const sign of [-1, 1]) {
      const cap = circle(radius, 0, Math.PI / 2);
      lines.push(cap.map(p => new Vector3(p.x, sign * (h + p.z), 0)),
        cap.map(p => new Vector3(0, sign * (h + p.z), p.x)));
    }
  }
  return lines;
}

function sphere(radius: number) {
  const ring = circle(radius, 0);
  return [ring, ring.map(p => new Vector3(p.x, p.z, 0)), ring.map(p => new Vector3(0, p.x, p.z))];
}

function shotLines(shots: Iterable<Projectile>) {
  return Array.from(shots, shot => [
    new Vector3(shot.previous.x, shot.previousHeight ?? shot.height, shot.previous.z),
    new Vector3(shot.position.x, shot.height, shot.position.z),
  ]);
}

export function createHitboxView(scene: Scene, rooms: readonly Room[], radius: number) {
  function draw(name: string, lines: Vector3[][], color: string, updatable = false) {
    const mesh = CreateLineSystem("hitbox-" + name, { lines, updatable }, scene);
    mesh.color = Color3.FromHexString(color);
    mesh.isPickable = false;
    mesh.renderingGroupId = 1;
    return mesh;
  }

  // Reuse the line buffer as shots move. Unused segments collapse to a point.
  function segments(name: string, color: string) {
    let mesh: LinesMesh | undefined;
    let capacity = 0;
    return (lines: Vector3[][]) => {
      if (!lines.length) return mesh?.setEnabled(false);
      if (!mesh || lines.length > capacity) {
        mesh?.dispose();
        capacity = lines.length;
        mesh = draw(name, lines, color, true);
        mesh.alwaysSelectAsActiveMesh = true;
      } else {
        mesh.setEnabled(true);
        while (lines.length < capacity) lines.push([lines[0][0], lines[0][0]]);
        CreateLineSystem(mesh.name, { lines, instance: mesh }, scene);
      }
    };
  }

  const attackColor = "#ff2020";
  const playerShots = segments("shots", "#ffdc45");
  const enemyShots = segments("enemy-shots", attackColor);
  const flame = segments("flame", "#ffad28");
  const swipes = new Map<Enemy, LinesMesh>();
  const blasts = new Map<LinesMesh, number>();
  const walls = rooms.flatMap(roomLines);
  if (walls.length) draw("walls", walls, "#50de91");
  const player = draw("player", body(radius, playerHeight, true), "#36dfff");
  const sector = (y: number) => [new Vector3(0, y, 0), ...circle(1, y, halfArc)];
  const melee = draw("melee", prism(sector(0), sector(playerHeight)), "#ffdc45");
  melee.setEnabled(false);
  const actors = new Map<Enemy, LinesMesh>();
  let gates: readonly Block[] | undefined;
  let gateMesh: LinesMesh | undefined;

  return (game: ReturnType<typeof createEncounter>, center: Vector3, alpha: number, seconds = 0) => {
    player.position.copyFrom(center);
    if (gates !== game.barriers) {
      gates = game.barriers;
      gateMesh?.dispose();
      gateMesh = gates?.length ? draw("gates", gates.flatMap(blockLines), "#50de91") : undefined;
    }
    for (const [enemy, mesh] of actors) {
      if (game.enemies.has(enemy)) continue;
      mesh.dispose();
      actors.delete(enemy);
      swipes.get(enemy)?.dispose();
      swipes.delete(enemy);
    }
    for (const enemy of game.enemies) {
      const { previous, position, definition } = enemy;
      let mesh = actors.get(enemy);
      if (!mesh) {
        mesh = draw("enemy", body(definition.radius, definition.height), "#ff00ff");
        actors.set(enemy, mesh);
      }
      mesh.position.set(previous.x + (position.x - previous.x) * alpha,
        (position.y ?? 0) + definition.height / 2, previous.z + (position.z - previous.z) * alpha);
      if (definition.projectile) continue;
      const elapsed = definition.recoverySeconds - enemy.attackRemaining;
      const winding = enemy.state === "AttackWindup";
      const striking = enemy.state === "AttackRecovery" && elapsed <= swipe.hitTicks * tickSeconds + 1e-10;
      let reach = swipes.get(enemy);
      if (winding || striking) {
        if (!reach) {
          reach = draw("crawler-melee", sphere(definition.attackRange), attackColor);
          swipes.set(enemy, reach);
        }
        reach.setEnabled(true);
        reach.alpha = winding ? .45 : 1;
        reach.position.set(position.x, position.y ?? 0, position.z);
      } else reach?.setEnabled(false);
    }

    playerShots(shotLines(game.shots));
    enemyShots(shotLines(game.enemyShots));
    const jet = game.flames.jet;
    flame(jet && !jet.release ? jet.ends.map(end => [
      new Vector3(jet.origin.x, jet.origin.y, jet.origin.z), new Vector3(end.x, end.y, end.z),
    ]) : []);

    // Keep instantaneous explosions readable for the same short interval as a slash.
    for (const [mesh, remaining] of blasts) {
      if (remaining > seconds && seconds > 0) blasts.set(mesh, remaining - seconds);
      else {
        mesh.dispose();
        blasts.delete(mesh);
      }
    }
    for (const { point, radius } of game.bursts) {
      const mesh = draw("blast", sphere(radius), "#ffdc45");
      mesh.position.set(point.x, point.y, point.z);
      blasts.set(mesh, .15);
    }
    const strike = game.meleeArc;
    melee.setEnabled(!!strike);
    if (strike) {
      const { position, aim, range } = strike;
      melee.position.set(position.x, position.y ?? 0, position.z);
      melee.rotation.y = Math.atan2(aim.x, aim.z);
      melee.scaling.set(range, 1, range);
    }
  };
}
