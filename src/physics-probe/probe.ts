import RAPIER from "@dimforge/rapier3d-compat";
import { ready } from "../physics/ready";
import { crawler } from "../game-core/enemies";
import { createDash } from "../game-core/energy";
import { createPlayer } from "../game-core/player";
import { combatTemplate } from "../game-core/room";
import { tickSeconds, ticksPerSecond } from "../game-core/time";

const offset = 0.01;
// Ignore contact corrections smaller than a thousandth of a world unit.
const minimumProgress = 0.001;
export { ready };

// A disposable fixture, independent of the live encounter and Babylon.js.
export async function runProbe(fps: 30 | 60 | 120) {
  await ready;
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  try {
    world.timestep = tickSeconds;
    const box = (x: number, z: number, width: number, depth: number, height: number, base = 0) =>
      world.createCollider(RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2)
        .setTranslation(x, base + height / 2, z));

    // Two floors meet under a three-unit opening. The far walls form a corner.
    const h = combatTemplate.wallHeight;
    box(-5, 0, 10, 12, 0.2, -0.2);
    box(5, 0, 10, 12, 0.2, -0.2);
    for (const z of [-3.75, 3.75]) box(0, z, 0.4, 4.5, h);
    const backWall = box(4, 0, 0.2, 10, h);
    box(2, 4, 4, 0.2, h);
    const cover = box(1, -2, 0.02, 1, 1.5);
    const gate = box(0, 0, 0.4, 3, h);
    const target = world.createCollider(RAPIER.ColliderDesc
      .capsule(crawler.height / 2 - crawler.radius, crawler.radius)
      .setTranslation(2.8, crawler.height / 2, 0).setSensor(true));

    const player = createPlayer({ x: -3, z: 0 });
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(player.position.x, 0.9 + offset, player.position.z));
    const capsule = world.createCollider(RAPIER.ColliderDesc.capsule(0.9 - player.radius, player.radius), body);
    const controller = world.createCharacterController(offset);
    world.step();

    // Exclude the player, but allow rays to hit the non-blocking target.
    const cast = (x: number, y: number, z: number) => world.castRay(
      new RAPIER.Ray({ x, y, z }, { x: 1, y: 0, z: 0 }), 7, true, undefined, undefined, capsule,
    )?.collider;
    const gateFirst = cast(-3, 0.9, 0) === gate;
    const thinCover = cast(0.5, 0.9, -2) === cover;
    controller.computeColliderMovement(capsule, { x: 5, y: 0, z: 0 });
    const gateTravel = controller.computedMovement().x;
    world.removeCollider(gate, true);
    world.step();
    const targetFirst = cast(-3, 0.9, 0) === target;
    const aboveTarget = cast(-3, 1.3, 0) === backWall;

    const dash = createDash();
    let ticks = 0;
    // Replay the same input schedule at virtual frame boundaries. No second timer.
    function replay(seconds: number, x: number, z: number, paused = false) {
      const length = Math.hypot(x, z);
      const start = ticks;
      for (let frame = 1; frame <= seconds * fps; frame++) {
        if (paused) continue;
        const due = start + Math.floor(frame * ticksPerSecond / fps);
        while (ticks < due) {
          const distance = player.speed * tickSeconds / length;
          const deltaXZ = dash.beginTick({ x: x / length, z: z / length }) ?? { x: x * distance, z: z * distance };
          controller.computeColliderMovement(capsule, { ...deltaXZ, y: 0 },
            RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
          const delta = controller.computedMovement();
          const p = body.translation();
          body.setNextKinematicTranslation({ x: p.x + delta.x, y: p.y + delta.y, z: p.z + delta.z });
          world.step();
          const next = body.translation();
          const progress = ((next.x - p.x) * x + (next.z - p.z) * z) / length;
          dash.finishTick(progress > minimumProgress);
          ticks++;
        }
      }
      return body.translation();
    }
    const seam = replay(1, 1, 0);
    const paused = replay(1, 1, 0, true);
    const slide = replay(0.5, 1, 1);
    dash.setHeld(true);
    const blocked = replay(0.5, 1, 0);
    const blockedEnergy = dash.energy.current;
    dash.setHeld(false);
    const corner = replay(0.5, 0, 1);
    dash.setHeld(true);
    const run = replay(0.5, 0, -1);
    return {
      fps, ticks, offset: controller.offset(), seam, paused, slide, blocked, corner, run,
      blockedEnergy, remaining: dash.energy.current,
      grounded: controller.computedGrounded(), gateTravel, gateFirst, thinCover, targetFirst, aboveTarget,
      bodies: world.bodies.len(), colliders: world.colliders.len(),
    };
  } finally {
    world.free();
  }
}

export type Trial = Awaited<ReturnType<typeof runProbe>>;

export function checks(t: Trial) {
  const near = (value: number, expected: number) => Math.abs(value - expected) < 0.005;
  return {
    "Floor seam": near(t.seam.x, 2) && near(t.seam.z, 0) && near(t.seam.y, 0.91),
    "Pause and resume": t.ticks === 180 && t.seam.x === t.paused.x &&
      t.seam.y === t.paused.y && t.seam.z === t.paused.z,
    "Wall slide": near(t.slide.x, 3.44) && near(t.slide.z, 2.5 / Math.SQRT2),
    "Blocked dash": near(t.blocked.x, t.slide.x) && near(t.blocked.z, t.slide.z) && t.blockedEnergy === 100,
    "Corner clearance": near(t.corner.x, 3.44) && near(t.corner.z, 3.44) && t.grounded,
    "Moving dash": near(t.corner.z - t.run.z, 4.5) && near(t.remaining, 75),
    "Closed gate": t.gateFirst && near(t.gateTravel, 2.34),
    "Thin cover": t.thinCover,
    "Open gate and target": t.targetFirst,
    "High ray clears target and hits wall": t.aboveTarget,
    "World counts": t.bodies === 1 && t.colliders === 9,
  };
}
