import type { Scene } from "@babylonjs/core/scene";
import { roomSolids } from "../game-core/collision";
import { createNavigation, distance } from "../game-core/navigation";
import type { Point, Room } from "../game-core/room";

export function floorTrails(rooms: readonly Room[]) {
  const main = new Map<Room, Point[]>(), branches = new Map<Room, Point[]>();
  // Placement orders parents before children. Match shared thresholds even
  // when a junction's forward door has rotated away from the east wall.
  rooms.forEach((room, index) => {
    if (room.initialLoot) {
      const door = room.sockets.find(s => s.open);
      if (door) branches.set(room, [door, door.entry]);
      return;
    }
    const doors = room.sockets.filter(s => s.open).map(socket => ({
      socket, neighbor: rooms.findIndex(other => other !== room &&
        other.sockets.some(s => s.open && distance(socket, s) === 0)),
    })).filter(d => d.neighbor >= 0);
    const incoming = doors.find(d => d.neighbor < index)?.socket;
    const outgoing = doors.find(d => d.neighbor > index && !rooms[d.neighbor].initialLoot)?.socket;
    const end = outgoing ?? room.transition ?? room.extraction;
    if (!end) return;
    const start = incoming ?? room.playerSpawn;
    const nav = createNavigation(room, [...roomSolids(room), ...(room.surfaces ?? [])], .45);
    // Approach each threshold straight through its centered entry point.
    const inside = incoming?.entry ?? start, target = outgoing?.entry ?? end;
    const cells = nav.route(inside, target).reverse();
    if (!cells.length) return;
    // Cut grid corners only where the player can clear the diagonal.
    const trunk = incoming ? [start, inside] : [start];
    for (let i = 0; i < cells.length; i++) {
      const next = cells[i + 1] ?? target;
      if (!nav.clear(trunk.at(-1)!, next)) trunk.push(cells[i]);
    }
    trunk.push(target);
    if (outgoing) trunk.push(end);
    main.set(room, trunk);
    // Each junction has at most one optional exit.
    for (const { socket, neighbor } of doors) {
      if (!rooms[neighbor].initialLoot) continue;
      // Tap the nearest point along the reinforced line, including long straights.
      let join = start;
      for (let i = 1; i < trunk.length; i++) {
        const a = trunk[i - 1], b = trunk[i];
        const dx = b.x - a.x, dz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((socket.x - a.x) * dx + (socket.z - a.z) * dz) /
          (dx * dx + dz * dz)));
        const point = { x: a.x + dx * t, z: a.z + dz * t };
        if (distance(point, socket) < distance(join, socket)) join = point;
      }
      const path = nav.route(join, socket.entry).reverse();
      if (path.length) branches.set(room, [join, ...path, socket.entry, socket]);
    }
  });
  return { main, branches };
}

// Hide only the static room scenery. Simulation, loot and encounter triggers
// continue to use the original connected layout.
export function hideSecretRooms(scene: Scene, rooms: readonly Room[]) {
  const secrets = rooms.filter(r => r.initialLoot).map(room => {
    const door = room.sockets.find(s => s.open)!;
    const meshes = scene.meshes.filter(m => !m.parent &&
      Math.abs(m.position.x - room.origin.x) < room.width / 2 &&
      Math.abs(m.position.z - room.origin.z) < room.depth / 2);
    for (const mesh of meshes) mesh.setEnabled(false);
    return { room, door, meshes };
  });
  return (player: Point, current: Room) => {
    for (const { room, door, meshes } of secrets) {
      const visible = current === room || distance(player, door) < 3;
      if (visible && meshes.length) {
        for (const mesh of meshes) mesh.setEnabled(true);
        meshes.length = 0;
      }
    }
  };
}
