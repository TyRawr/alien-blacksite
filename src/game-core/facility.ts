import { alignedOrigin, instantiateRoom, type Rotation, type Point, type Room } from "./room";
import { templates } from "./templates";
import { validateTemplate } from "./validate-room";

export function createFacility(preview?: string | null, rotation: Rotation = 0): Room[] {
  const selected = templates.find(template => template.id === preview);
  if (selected) {
    validateTemplate(selected, rotation);
    return [instantiateRoom(selected, undefined, rotation)];
  }

  const rooms: Room[] = [];
  for (const id of ["entry", "combat", "final"]) {
    const template = templates.find(t => t.id === id)!;
    validateTemplate(template);
    const previous = rooms.at(-1);
    const exit = previous?.sockets.find(s => s.facing === "east");
    const entrance = template.sockets.find(s => s.facing === "west");
    if (previous && (!exit || !entrance)) throw new Error(`Missing connection to ${id}`);
    const origin = exit && entrance ? alignedOrigin(exit, entrance) : undefined;
    const room = instantiateRoom(template, origin);
    room.instanceId = `0${rooms.length + 1} · ${id}`;
    if (exit && entrance) {
      exit.open = true;
      room.sockets[template.sockets.indexOf(entrance)].open = true;
    }
    rooms.push(room);
  }
  return rooms;
}

export function roomAt(rooms: readonly Room[], position: Point, current: Room) {
  const contains = (room: Room) =>
    Math.abs(position.x - room.origin.x) <= room.width / 2 &&
    Math.abs(position.z - room.origin.z) <= room.depth / 2;
  // On the shared boundary retain the previous room until the center crosses.
  return contains(current) ? current : rooms.find(contains) ?? current;
}
