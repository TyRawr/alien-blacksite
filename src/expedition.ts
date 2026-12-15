import { createFacility } from "./game-core/facility";
import { createFloorRandom, generationVersions } from "./game-core/generation";
import { populateFloor } from "./game-core/population";
import { rotations, type Room } from "./game-core/room";
import { createRoomGraph } from "./game-core/room-graph";
import { placeValidatedFloor } from "./game-core/validate-floor";

export interface ExpeditionFloor {
  rooms: Room[];
  notice: string;
  seed?: number;
  floorIndex?: number;
}

export function generateFloor(expeditionSeed: number, floorIndex: number, floorCount = 2): ExpeditionFloor {
  if (floorIndex >= floorCount) throw new RangeError("Floor outside expedition");
  const floor = createFloorRandom({ expeditionSeed, floorIndex, ...generationVersions });
  const { generatorVersion, contentVersion } = floor.metadata;
  const graph = createRoomGraph(floor.random, floorIndex + 1 === floorCount ? "extraction" : "transition");
  const layout = placeValidatedFloor(graph, floor);
  const { rooms } = populateFloor(graph, layout, floor);
  const notice = `Seed ${expeditionSeed} · G${generatorVersion} C${contentVersion} · Floor ${floorIndex + 1}/${floorCount}`;
  return { rooms, notice, seed: expeditionSeed, floorIndex };
}

// Resolve the entire layout before constructing the scene or binding input.
export function previewExpedition(search: string, development = false): ExpeditionFloor {
  const params = new URLSearchParams(search);
  const preview = development ? params.get("room") : null;
  const seed = params.get("seed") ?? "random";
  if (preview || params.get("fixed") === "1") {
    const rotation = rotations.find(value => String(value) === params.get("rotation"));
    return { rooms: createFacility(preview, rotation), notice: "" };
  }

  const expeditionSeed = seed === "random" ? crypto.getRandomValues(new Uint32Array(1))[0]
    : /^[0-9]+$/.test(seed) ? Number(seed) : NaN;
  if (!Number.isInteger(expeditionSeed) || expeditionSeed > 0xffffffff) {
    return { rooms: createFacility(), notice: "Invalid seed · Fixed map" };
  }
  try {
    return generateFloor(expeditionSeed, 0, params.get("floors") === "1" ? 1 : 2);
  } catch (error) {
    console.error("Floor generation failed", expeditionSeed, error);
    return { rooms: createFacility(), notice: `Seed ${expeditionSeed} failed · Fixed map` };
  }
}
