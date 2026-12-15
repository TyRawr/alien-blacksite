interface GraphRules {
  minRouteRooms: number;
  maxRouteRooms: number;
  minBranches: number;
  maxBranches: number;
}

export const defaultGraphRules: Readonly<GraphRules> = Object.freeze({
  minRouteRooms: 3, maxRouteRooms: 4, minBranches: 0, maxBranches: 2,
});

type Destination = "transition" | "extraction";

interface GraphRoom {
  id: string;
  role: "entry" | "encounter" | "optional" | Destination;
  mandatoryEncounter: boolean;
}

interface Connection {
  id: string;
  from: string;
  to: string;
}

export interface RoomGraph {
  rooms: GraphRoom[];
  edges: Connection[];
  requiredPath: string[];
}

// Consume the floor's private stream. IDs are local to this floor.
// Edges are bidirectional, ordered outward from entry for placement.
export function createRoomGraph(random: () => number, destination: Destination,
  rules = defaultGraphRules): RoomGraph {
  const { minRouteRooms, maxRouteRooms, minBranches, maxBranches } = rules;
  if (![minRouteRooms, maxRouteRooms, minBranches, maxBranches].every(Number.isInteger) ||
      minRouteRooms < 2 || minRouteRooms > maxRouteRooms ||
      minBranches < 0 || minBranches > maxBranches || maxRouteRooms + maxBranches > 32) {
    throw new RangeError("Invalid room counts: require entry and destination, ordered ranges and at most 32 rooms");
  }
  // Only internal route rooms can supply a third socket.
  if (maxBranches > maxRouteRooms - 2) {
    throw new RangeError("Branch demand exceeds available junctions");
  }

  function pick(min: number, max: number) {
    const draw = random();
    if (!(draw >= 0 && draw < 1)) throw new RangeError("Expected a floor draw in [0, 1)");
    return min + Math.floor(draw * (max - min + 1));
  }
  const length = pick(Math.max(minRouteRooms, minBranches + 2), maxRouteRooms);
  const branchCount = pick(minBranches, Math.min(maxBranches, length - 2));
  const rooms: GraphRoom[] = [];
  const edges: Connection[] = [];
  const requiredPath: string[] = [];

  function add(id: string, role: GraphRoom["role"], parent?: string) {
    rooms.push({ id, role, mandatoryEncounter: role === "encounter" || role === "extraction" });
    if (parent) edges.push({ id: `${parent}:${id}`, from: parent, to: id });
  }

  for (let i = 0; i < length; i++) {
    const role = i === 0 ? "entry" : i === length - 1 ? destination : "encounter";
    const id = `route-${i}`;
    add(id, role, requiredPath.at(-1));
    requiredPath.push(id);
  }

  // Sample junctions without replacement. No retries or duplicate edges.
  const junctions = requiredPath.slice(1, -1);
  for (let i = 0; i < branchCount; i++) {
    const [parent] = junctions.splice(pick(0, junctions.length - 1), 1);
    add(`branch-${i}`, "optional", parent);
  }
  return { rooms, edges, requiredPath };
}
