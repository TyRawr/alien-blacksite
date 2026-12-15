import { expect, test } from "vitest";
import { roomSolids, segmentBlocked } from "./collision";
import { createMovement } from "../physics/movement";
import { createFacility } from "./facility";
import { alignedOrigin, instantiateRoom, rotate, rotations, type Rotation } from "./room";
import { templates } from "./templates";
import { validateTemplate } from "./validate-room";

const [entry, combat, final] = templates;

test.each(rotations)("%i° preserves socket IDs, paths and local geometry", rotation => {
  const inverse = rotations[(4 - rotation / 90) % 4];
  for (const template of templates) {
    validateTemplate(template, rotation);
    const rotated = instantiateRoom(template, undefined, rotation);
    const original = instantiateRoom(template);
    expect(rotated.sockets.map(s => s.id)).toEqual(original.sockets.map(s => s.id));
    expect(rotated.sockets.every(s => !s.open && s.width === 3)).toBe(true);
    expect(rotated.width * rotated.depth).toBe(template.width * template.depth);
    expect(instantiateRoom(rotated, undefined, inverse)).toEqual(original);
  }

  const a = instantiateRoom(entry, { x: 12, z: -18 }, rotation);
  const exit = a.sockets[0];
  const local = instantiateRoom(combat, undefined, rotation).sockets[0];
  const b = instantiateRoom(combat, alignedOrigin(exit, local), rotation);
  const entrance = b.sockets[0];
  expect(entrance).toMatchObject({ x: exit.x, z: exit.z });
  const blocked = () => segmentBlocked(exit.entry, entrance.entry, [...roomSolids(a), ...roomSolids(b)]);
  expect(blocked()).toBe(true);
  exit.open = entrance.open = true;
  expect(blocked()).toBe(false);

  const motion = createMovement([a, b]);
  try {
    motion.step();
    const position = { ...exit.entry };
    const forward = rotate({ x: 1, z: 0 }, rotation);
    for (let tick = 0; tick < 48; tick++) {
      motion.movePlayer(position, { x: forward.x / 12, z: forward.z / 12 }, 0.45);
    }
    expect(position.x).toBeCloseTo(entrance.entry.x);
    expect(position.z).toBeCloseTo(entrance.entry.z);
  } finally {
    motion.dispose();
  }
});

test("a quarter turn maps east to north before translation and isolates repeated instances", () => {
  const origin = { x: 20, z: -8 };
  const room = instantiateRoom(entry, origin, 90);
  expect(room).toMatchObject({ width: 14, depth: 16, playerSpawn: { x: 24, z: -14 },
    lootSpawns: [{ x: 16, z: -13 }] });
  expect(room.sockets[0]).toMatchObject({ id: "east", facing: "north", x: 20, z: 0, entry: { x: 20, z: -2 } });
  expect(room.obstacles[2]).toMatchObject({ width: 0.5, depth: 3, vaultable: true });
  const other = instantiateRoom(entry, { x: 36, z: -8 }, 90);
  expect(other.instanceId).not.toBe(room.instanceId);
  expect(instantiateRoom(entry, origin, 90).instanceId).toBe(room.instanceId);
  room.sockets[0].open = true;
  room.surfaces![0].height = 0;
  expect(other.sockets[0].open).toBe(false);
  expect(other.surfaces![0].height).toBe(0.75);
  const destination = instantiateRoom(final, origin, 90);
  expect(destination.extraction).toEqual({ x: 20, z: 1, radius: 1.5 });
  expect(destination.enemySpawns[0]).toEqual({ x: 12, z: -11 });
});

test("invalid placement, orientation, envelopes and sockets fail explicitly", () => {
  const door = entry.sockets[0];
  expect(() => instantiateRoom(entry, { x: 0.5, z: 0 })).toThrow(/grid/);
  expect(() => rotate(door, 45 as Rotation)).toThrow(/quarter turn/);
  expect(() => validateTemplate({ ...entry, depth: 13 })).toThrow(/footprint/);
  expect(() => validateTemplate({ ...entry, wallHeight: 4.1 })).toThrow(/envelope/);
  expect(() => validateTemplate({ ...entry, obstacles: [{ ...entry.obstacles[0], height: 5 }] })).toThrow(/envelope/);
  expect(() => validateTemplate({ ...entry, sockets: [{ ...door, z: 0.5 }] })).toThrow(/grid/);
  expect(() => validateTemplate({ ...entry, sockets: [{ ...door, width: 0.9 }] }, 90)).toThrow(/narrow/);
  expect(() => validateTemplate({ ...combat, sockets: combat.sockets.map(s => ({ ...s, id: "same" })) })).toThrow(/ID/);
});

test("preview turns leave default and unknown room layouts unchanged", () => {
  expect(createFacility("unknown", 90)).toEqual(createFacility());
  expect(createFacility("entry")).toEqual([instantiateRoom(entry)]);
  expect(createFacility().map(r => [r.instanceId, r.origin.x, r.origin.z])).toEqual([
    ["01 · entry", 0, 0], ["02 · combat", 18, -2], ["03 · final", 40, -4],
  ]);
});
