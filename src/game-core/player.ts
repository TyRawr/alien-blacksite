import { createSprint } from "./energy";
import { tickSeconds, ticksPerSecond } from "./time";
import { slideCircle } from "./collision";
import type { Block, ActorPosition, Point } from "./room";

export interface Player {
  maxHealth: number;
  health: number;
  position: ActorPosition;
  aim: Point;
  speed: number;
  radius: number;
}

export interface Movement {
  right: number;
  up: number;
}

export function createPlayer(spawn: Point, speed = 5, radius = 0.45): Player {
  const maxHealth = 100;
  return {
    position: { ...spawn }, speed, radius, aim: { x: -Math.SQRT1_2, z: Math.SQRT1_2 },
    maxHealth, health: maxHealth,
  };
}

export function damagePlayer(player: Player, amount: number) {
  if (player.health <= 0 || !(amount > 0)) return;
  player.health = Math.max(0, Math.min(player.maxHealth, player.health - amount));
}

export function movePlayer(
  player: Player,
  { right, up }: Movement,
  seconds: number,
  solids: readonly Block[] = [],
  multiplier = 1,
  resolve = slideCircle,
) {
  const length = Math.hypot(right, up);
  if (!length || player.health <= 0) return;

  // At the fixed camera yaw, screen right is (+X,+Z) and up is (-X,+Z).
  const scale = player.speed * multiplier * seconds / (length * Math.SQRT2);
  const delta = { x: (right - up) * scale, z: (right + up) * scale };
  resolve(player.position, delta, player.radius, solids);
}

export function createSimulation(player: Player, solids: readonly Block[] = [], motion?: {
  step(): void;
  movePlayer(position: Point, delta: Point, radius: number): void;
}) {
  const previous = { ...player.position };
  let remainder = 0;
  const sprint = createSprint();
  return {
    previous, sprint,
    advance(seconds: number, input: Movement, onStep?: (seconds: number, sprinted: boolean) => void) {
      remainder += seconds * ticksPerSecond;
      while (player.health > 0 && remainder + 1e-10 >= 1) {
        Object.assign(previous, player.position);
        motion?.step();
        movePlayer(player, input, tickSeconds, solids, sprint.multiplier, motion?.movePlayer);
        const moved = Math.hypot(player.position.x - previous.x, player.position.z - previous.z) > 1e-10;
        const sprinted = sprint.step(tickSeconds, moved);
        onStep?.(tickSeconds, sprinted);
        remainder -= 1;
      }
      return player.health === 0 ? 1 : Math.max(0, remainder);
    },
  };
}

export function aimAt(player: Player, target?: Point, origin = player.position) {
  if (!target || player.health <= 0) return;
  const x = target.x - origin.x;
  const z = target.z - origin.z;
  const distance = Math.hypot(x, z);
  if (!Number.isFinite(distance) || distance < 0.01) return;
  player.aim.x = x / distance;
  player.aim.z = z / distance;
}
