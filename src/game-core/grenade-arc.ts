import { playerHeight } from "./player";
import { roomGrid, type ActorPosition } from "./room";

type Position = Required<ActorPosition>;

function peak(feet: number, targetY: number) {
  return Math.min(roomGrid.verticalEnvelope, Math.max(feet + playerHeight + .35, targetY + .05));
}

// For constant acceleration, time to/from the apex is proportional to
// sqrt(vertical distance). Solve for gravity to keep a low arc at any range.
export function grenadeArc(start: Position, target: Position, feet: number, speed: number) {
  const dx = target.x - start.x, dz = target.z - start.z;
  const seconds = Math.max(.45, Math.hypot(dx, dz) / speed);
  const apex = Math.max(start.y, peak(feet, target.y));
  const rise = Math.sqrt(apex - start.y);
  const rate = (rise + Math.sqrt(Math.max(0, apex - target.y))) / seconds;
  return {
    velocity: { x: dx / seconds, y: 2 * rise * rate, z: dz / seconds },
    arc: { gravity: 2 * rate * rate, target: { ...target }, seconds },
  };
}

// Raising the barrel moves its muzzle. Find the elevation whose tangent
// matches the arc starting at that muzzle, including very close targets.
export function barrelElevation(pivot: Position, target: Position, feet: number, length: number) {
  const range = Math.hypot(target.x - pivot.x, target.z - pivot.z);
  const apex = peak(feet, target.y);
  const drop = Math.sqrt(Math.max(0, apex - target.y));
  let low = 0, high = Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const angle = (low + high) / 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    const rise = Math.sqrt(Math.max(0, apex - pivot.y - length * s));
    if (s * (range - length * c) < c * 2 * rise * (rise + drop)) low = angle;
    else high = angle;
  }
  return (low + high) / 2;
}
