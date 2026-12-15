import RAPIER from "@dimforge/rapier3d-compat";
import { createFacility } from "../game-core/facility";
import { tickSeconds } from "../game-core/time";
import { addRoomColliders, roomQueryGroups } from "../physics/room-colliders";

// Called after the shared Rapier initialization. All checks use actual room instances.
export function checkFacility() {
  const rooms = createFacility();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  try {
    world.timestep = tickSeconds;
    const installed = rooms.map(room => addRoomColliders(world, room));
    world.step();
    const count = world.colliders.len();
    const floors = rooms.every(({ playerSpawn }, i) => {
      const ray = new RAPIER.Ray({ ...playerSpawn, y: 1 }, { x: 0, y: -1, z: 0 });
      const hit = world.castRay(ray, 2, true, undefined, roomQueryGroups);
      return hit?.collider === installed[i].floor && Math.abs(hit.timeOfImpact - 1) < 1e-5;
    });

    const [, combat, final] = installed;
    const passages = rooms.flatMap(room => room.sockets.filter(s => s.facing === "east" && s.open));
    const seams = passages.every(({ x, z }) => [-0.01, 0, 0.01].every(dx => {
      const down = new RAPIER.Ray({ x: x + dx, y: 1, z }, { x: 0, y: -1, z: 0 });
      const hit = world.castRay(down, 2, true, undefined, roomQueryGroups);
      return hit && Math.abs(hit.timeOfImpact - 1) < 1e-5;
    }));
    function blocked() {
      return passages.map(({ x, z }) => {
        const ray = new RAPIER.Ray({ x: x - 1, y: 0.9, z }, { x: 1, y: 0, z: 0 });
        return Boolean(world.castRay(ray, 2, true, undefined, roomQueryGroups));
      });
    }
    const open = passages.length === 2 && !blocked().some(Boolean);
    combat.setLocked(true);
    const combatLocked = blocked().every(Boolean);
    combat.setLocked(false);
    const reopened = !blocked().some(Boolean);
    final.setLocked(true);
    const [west, east] = blocked();
    final.setLocked(false);
    const reset = !blocked().some(Boolean) && world.colliders.len() === count;
    for (const room of installed) room.dispose();

    return {
      "Three level floors": floors,
      "Floor seams": seams,
      "Open passages": open,
      "Combat locks both exits": combatLocked,
      "Combat reopens both exits": reopened,
      "Final locks only its entrance": !west && east,
      "Reset without new colliders": reset,
      "Room disposal": world.colliders.len() === 0,
    };
  } finally {
    world.free();
  }
}
